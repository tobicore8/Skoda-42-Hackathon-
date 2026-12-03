// Builds the test logins from environment variables. Used by `make setup` (scripts/seed-users.ts).
import { hashPassword } from './auth';
import type { StoredUser } from './storage';
import type { Role } from '../shared/types';

/** Role, env prefix and synthetic display name for every seeded login. */
export const SEED_ACCOUNTS: { role: Role; prefix: string; displayName: string; unit?: string }[] = [
  { role: 'leader', prefix: 'APP_LEADER', displayName: 'Test Leader', unit: 'Unit A' },
  { role: 'hr', prefix: 'APP_HR', displayName: 'Test HR Partner' },
  { role: 'manager', prefix: 'APP_MANAGER', displayName: 'Test Manager', unit: 'Unit A' },
  { role: 'admin', prefix: 'APP_ADMIN', displayName: 'Test Admin' },
];

export function buildSeedUsers(env: Record<string, string | undefined>): StoredUser[] {
  const missing = SEED_ACCOUNTS.flatMap(({ prefix }) =>
    [`${prefix}_USER`, `${prefix}_PASSWORD`].filter((name) => !env[name]));
  if (missing.length) throw new Error(`Missing in .env: ${missing.join(', ')}. See .env.example.`);

  const usernames = SEED_ACCOUNTS.map(({ prefix }) => env[`${prefix}_USER`]);
  if (new Set(usernames).size !== usernames.length) throw new Error('Each test login needs its own username.');

  return SEED_ACCOUNTS.map(({ role, prefix, displayName, unit }) => ({
    id: `user-${role}`,
    username: env[`${prefix}_USER`]!,
    role,
    displayName,
    ...(unit ? { unit } : {}),
    passwordHash: hashPassword(env[`${prefix}_PASSWORD`]!),
  }));
}
