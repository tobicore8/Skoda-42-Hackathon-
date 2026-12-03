// JSON file storage. Journeys are committed config, users are generated runtime data.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JourneySchema } from '../shared/schemas';
import type { Journey, User } from '../shared/types';

export const JOURNEYS_DIR = 'config/journeys';
export const USERS_FILE = 'data/runtime/users.json';

/** A user as stored on disk. The password hash never leaves the server. */
export interface StoredUser extends User { username: string; passwordHash: string }

const SAFE_ID = /^[a-z0-9-]+$/;

/** Reads and validates one journey file. Broken JSON or a schema error is reported and gives null. */
function loadJourney(file: string): Journey | null {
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
  return result.data;
}

export function readJourney(dir: string, id: string): Journey | null {
  if (!SAFE_ID.test(id)) return null;
  const file = join(dir, `${id}.json`);
  return existsSync(file) ? loadJourney(file) : null;
}

/** Lists all valid journeys. Invalid files are skipped and reported, so one bad file cannot break the app. */
export function listJourneys(dir: string): Journey[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => loadJourney(join(dir, f)) ?? []);
}

export function readUsers(file: string): StoredUser[] {
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')) as StoredUser[];
}

export const toPublicUser = ({ id, role, displayName, unit }: StoredUser): User =>
  (unit ? { id, role, displayName, unit } : { id, role, displayName });
