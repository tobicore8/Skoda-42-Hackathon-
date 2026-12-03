// Builds the test logins from environment variables. Used by `make setup` (scripts/seed-users.ts).
import { hashPassword } from './auth';
import type { MeetingRole, StoredUser } from './storage';
import type { Role } from '../shared/types';

/** Role, env prefix and synthetic display name for every seeded login. */
export const SEED_ACCOUNTS: { role: Role; prefix: string; displayName: string; unit?: string; meetingRoles?: MeetingRole[]; id?: string; optional?: boolean }[] = [
  { role: 'leader', prefix: 'APP_LEADER', displayName: 'Test Leader', unit: 'Unit A' },
  { role: 'hr', prefix: 'APP_HR', displayName: 'Test HR Partner', meetingRoles: ['hrbp'] },
  { role: 'manager', prefix: 'APP_MANAGER', displayName: 'Test Manager', unit: 'Unit A', meetingRoles: ['manager'] },
  { role: 'admin', prefix: 'APP_ADMIN', displayName: 'Test Admin' },
  // A second leader who confirms 'mentor' and 'peer' meetings. APP_MENTOR_* falls back to defaults so older .env files keep working.
  { role: 'leader', id: 'user-mentor', prefix: 'APP_MENTOR', displayName: 'Test Mentor', unit: 'Unit A', meetingRoles: ['mentor'] },
  // A leader whose next mission in 'First 90 days' is the Boot & Wasser scenario (scripts/seed-demo.ts), for the live demo (docs/DEMO.md).
  { role: 'leader', id: 'user-demo', prefix: 'APP_DEMO', displayName: 'Demo Leader', unit: 'Unit A' },
];

const DEFAULTS = {
  APP_MENTOR_USER: 'mentor', APP_MENTOR_PASSWORD: 'changeme', APP_DEMO_USER: 'demo', APP_DEMO_PASSWORD: 'changeme',
} as Record<string, string>;

export function buildSeedUsers(env: Record<string, string | undefined>): StoredUser[] {
  const value = (name: string) => env[name] ?? DEFAULTS[name];
  const missing = SEED_ACCOUNTS.flatMap(({ prefix }) =>
    [`${prefix}_USER`, `${prefix}_PASSWORD`].filter((name) => !value(name)));
  if (missing.length) throw new Error(`Missing in .env: ${missing.join(', ')}. See .env.example.`);

  const usernames = SEED_ACCOUNTS.map(({ prefix }) => value(`${prefix}_USER`));
  if (new Set(usernames).size !== usernames.length) throw new Error('Each test login needs its own username.');

  return SEED_ACCOUNTS.map(({ role, prefix, displayName, unit, meetingRoles, id }) => ({
    id: id ?? `user-${role}`,
    username: value(`${prefix}_USER`)!,
    role,
    displayName,
    ...(unit ? { unit } : {}),
    ...(meetingRoles ? { meetingRoles } : {}),
    passwordHash: hashPassword(value(`${prefix}_PASSWORD`)!),
  }));
}
