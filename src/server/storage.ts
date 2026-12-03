// JSON file storage. Journeys are committed config, users are generated runtime data.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { levelsWithoutTest } from '../engine/unlock';
import { JourneySchema, ProgressSchema } from '../shared/schemas';
import type { AppEvent, Journey, Progress, User } from '../shared/types';

export const JOURNEYS_DIR = 'config/journeys';
export const USERS_FILE = 'data/runtime/users.json';
export const PROGRESS_FILE = 'data/runtime/progress.json';
export const EVENTS_FILE = 'data/runtime/events.jsonl';

/** Who a user can be for a meeting mission. 'peer' needs no entry: any other leader counts. */
export type MeetingRole = 'hrbp' | 'mentor' | 'manager' | 'peer';

/**
 * A user as stored on disk. The password hash never leaves the server.
 * profile: experience and work environment of a leader, set by HR (or seeded). It filters the path (engine/audience.ts).
 */
export interface StoredUser extends User {
  username: string;
  passwordHash: string;
  meetingRoles?: MeetingRole[];
  profile?: Progress['profile'];
  /** Allowed to toggle showroom/unlock-all mode at runtime (dev test login only). */
  canUnlockAll?: boolean;
  /** Per-user showroom unlock-all toggle state. */
  unlockAll?: boolean;
}

const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** Reads and validates one journey file. Broken JSON, a schema error or an id that differs from the file name gives null. */
function loadJourney(file: string, id: string): Journey | null {
  // Same rule as journeyPath, so the list never shows a journey that GET /api/journeys/:id cannot serve.
  if (!SAFE_ID.test(id)) {
    console.error(`Skipping journey ${file}: the file name is not a valid id (1-64 lowercase letters, digits, dashes).`);
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    console.error(`Skipping journey ${file}: not valid JSON.`, error);
    return null;
  }
  const result = JourneySchema.safeParse(raw);
  if (!result.success) {
    console.error(`Skipping invalid journey ${file}:`, result.error.issues);
    return null;
  }
  // A copied or renamed file would otherwise be served under the wrong id. (PUT may still replace it, which makes name and id match.)
  if (result.data.id !== id) {
    console.error(`Skipping journey ${file}: its id "${result.data.id}" does not match the file name.`);
    return null;
  }
  // The admin API refuses such a journey; a hand-edited file only gets a warning so it still loads.
  const stuck = levelsWithoutTest(result.data);
  if (stuck.length) console.warn(`Journey ${file}: the final test of level ${stuck.join(', ')} has no shown mission for some profile, so those leaders can never pass it.`);
  return result.data;
}

/** Path of a journey file, or null if the id could escape the folder. */
export const journeyPath = (dir: string, id: string): string | null =>
  (SAFE_ID.test(id) ? join(dir, `${id}.json`) : null);

export function readJourney(dir: string, id: string): Journey | null {
  const file = journeyPath(dir, id);
  return file && existsSync(file) ? loadJourney(file, id) : null;
}

/** Saves a journey atomically (temp file + rename). The previous version is kept as `<id>.json.bak`. */
export function writeJourney(dir: string, journey: Journey): void {
  const file = journeyPath(dir, journey.id);
  if (!file) throw new Error(`Unsafe journey id: ${journey.id}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${file}.tmp`, `${JSON.stringify(journey, null, 2)}\n`);
  // Back up only after the new version is on disk, so a failed write cannot overwrite the last good .bak.
  if (existsSync(file)) copyFileSync(file, `${file}.bak`);
  renameSync(`${file}.tmp`, file);
}

/** Lists all valid journeys. Invalid files are skipped and reported, so one bad file cannot break the app. */
export function listJourneys(dir: string): Journey[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => loadJourney(join(dir, f), f.slice(0, -'.json'.length)) ?? []);
}

export function readUsers(file: string): StoredUser[] {
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')) as StoredUser[];
}

/** Sets a leader's profile. Writes a temp file and renames it. Returns false if there is no such leader. */
export function writeUserProfile(file: string, userId: string, profile: Progress['profile']): boolean {
  const users = readUsers(file);
  const user = users.find((u) => u.id === userId && u.role === 'leader');
  if (!user) return false;
  user.profile = profile;
  writeFileSync(`${file}.tmp`, `${JSON.stringify(users, null, 2)}\n`);
  renameSync(`${file}.tmp`, file);
  return true;
}

/** Toggles per-user showroom unlock-all mode. Only allowed for users with canUnlockAll enabled. */
export function writeUserUnlockAll(file: string, userId: string, enabled: boolean): boolean {
  const users = readUsers(file);
  const user = users.find((u) => u.id === userId && u.canUnlockAll === true);
  if (!user) return false;
  user.unlockAll = enabled;
  writeFileSync(`${file}.tmp`, `${JSON.stringify(users, null, 2)}\n`);
  renameSync(`${file}.tmp`, file);
  return true;
}

export const toPublicUser = ({ id, role, displayName, unit }: StoredUser): User =>
  (unit ? { id, role, displayName, unit } : { id, role, displayName });

// Progress of all users in one file, keyed by "<userId>/<journeyId>". Fine for a demo-sized cohort.
type ProgressFile = Record<string, Progress>;
const progressKey = (userId: string, journeyId: string) => `${userId}/${journeyId}`;

function readProgressFile(file: string): ProgressFile {
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, 'utf8')) as ProgressFile;
}

/** All progress records, for aggregated dashboards only. */
export function readAllProgress(file: string): Progress[] {
  return Object.values(readProgressFile(file)).map((p) => ProgressSchema.parse(p));
}

export function readProgress(file: string, userId: string, journeyId: string): Progress | null {
  const stored = readProgressFile(file)[progressKey(userId, journeyId)];
  return stored ? ProgressSchema.parse(stored) : null;
}

/** Saves one user's progress. Writes a temp file and renames it, so a crash cannot leave half a file. */
export function writeProgress(file: string, progress: Progress): void {
  const all = readProgressFile(file);
  all[progressKey(progress.userId, progress.journeyId)] = progress;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2));
  renameSync(`${file}.tmp`, file);
}

// Analytics events, one JSON object per line. Appending is cheap and a crash loses at most one line.
export function appendEvent(file: string, event: AppEvent): void {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, JSON.stringify(event) + '\n');
}

export function readEvents(file: string): AppEvent[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as AppEvent);
}

// Private notes (reflections and action proofs), keyed by "<userId>/<journeyId>/<missionId>". Only the owner reads them back.
type NotesFile = Record<string, { text: string; at: string }>;
const noteKey = (userId: string, journeyId: string, missionId: string) => `${userId}/${journeyId}/${missionId}`;

function readNotesFile(file: string): NotesFile {
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, 'utf8')) as NotesFile;
}

export function readNote(file: string, userId: string, journeyId: string, missionId: string): string | null {
  return readNotesFile(file)[noteKey(userId, journeyId, missionId)]?.text ?? null;
}

export function writeNote(file: string, userId: string, journeyId: string, missionId: string, text: string): void {
  const all = readNotesFile(file);
  all[noteKey(userId, journeyId, missionId)] = { text, at: new Date().toISOString() };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2));
  renameSync(`${file}.tmp`, file);
}

// Verified meetings, keyed by "<userId>/<journeyId>/<missionId>". A meeting mission can only be completed after one exists.
type MeetingsFile = Record<string, { withUserId: string; at: string }>;
const meetingKey = (userId: string, journeyId: string, missionId: string) => `${userId}/${journeyId}/${missionId}`;

function readMeetingsFile(file: string): MeetingsFile {
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, 'utf8')) as MeetingsFile;
}

export const isMeetingVerified = (file: string, userId: string, journeyId: string, missionId: string): boolean =>
  meetingKey(userId, journeyId, missionId) in readMeetingsFile(file);

export function writeMeeting(file: string, userId: string, journeyId: string, missionId: string, withUserId: string): void {
  const all = readMeetingsFile(file);
  all[meetingKey(userId, journeyId, missionId)] = { withUserId, at: new Date().toISOString() };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2));
  renameSync(`${file}.tmp`, file);
}
