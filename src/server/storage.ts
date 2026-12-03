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

export function readJourney(dir: string, id: string): Journey | null {
  if (!SAFE_ID.test(id)) return null;
  const file = join(dir, `${id}.json`);
  if (!existsSync(file)) return null;
  return JourneySchema.parse(JSON.parse(readFileSync(file, 'utf8')));
}

/** Lists all valid journeys. Invalid files are skipped and reported, so one bad file cannot break the app. */
export function listJourneys(dir: string): Journey[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      const result = JourneySchema.safeParse(JSON.parse(readFileSync(join(dir, f), 'utf8')));
      if (!result.success) {
        console.error(`Skipping invalid journey ${f}:`, result.error.issues);
        return [];
      }
      return [result.data];
    });
}

export function readUsers(file: string): StoredUser[] {
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')) as StoredUser[];
}

export const toPublicUser = ({ id, role, displayName, unit }: StoredUser): User =>
  (unit ? { id, role, displayName, unit } : { id, role, displayName });
