// Builds the test logins from environment variables. Used by `make setup` (scripts/seed-users.ts).
import { hashPassword } from './auth';
import type { MeetingRole, StoredUser } from './storage';
import type { Progress, Role } from '../shared/types';

type Profile = Progress['profile'];
const OFFICE_FIRST: Profile = { experience: 'first', environment: 'office' };
const PRODUCTION_FIRST: Profile = { experience: 'first', environment: 'production' };

/**
 * Role, env prefix and synthetic display name for every seeded login.
 * Leaders get a profile here as HR would set it (no onboarding questions, #19).
 */
export const SEED_ACCOUNTS: {
  role: Role; prefix: string; displayName: string; unit?: string; meetingRoles?: MeetingRole[]; id?: string; profile?: Profile; canUnlockAll?: boolean;
}[] = [
  { role: 'leader', prefix: 'APP_LEADER', displayName: 'Tereza Malinová', unit: 'Unit A', profile: OFFICE_FIRST },
  { role: 'hr', prefix: 'APP_HR', displayName: 'Veronika Šindelářová', meetingRoles: ['hrbp'] },
  { role: 'manager', prefix: 'APP_MANAGER', displayName: 'Martin Kopecký', unit: 'Unit A', meetingRoles: ['manager'] },
  { role: 'admin', prefix: 'APP_ADMIN', displayName: 'Ondřej Vávra' },
  // A second leader who confirms 'mentor' and 'peer' meetings. APP_MENTOR_* falls back to defaults so older .env files keep working.
  { role: 'leader', id: 'user-mentor', prefix: 'APP_MENTOR', displayName: 'Klára Dvořáková', unit: 'Unit A', meetingRoles: ['mentor'], profile: { experience: 'experienced', environment: 'office' } },
  // A new team lead on the shop floor (Meister), fresh: shows the production path.
  { role: 'leader', id: 'user-meister', prefix: 'APP_MEISTER', displayName: 'Radek Holub', unit: 'Unit B', profile: PRODUCTION_FIRST },
  // A leader whose next mission in 'First 90 days' is the Boot & Wasser scenario (scripts/seed-demo.ts), for the live demo (docs/DEMO.md).
  { role: 'leader', id: 'user-demo', prefix: 'APP_DEMO', displayName: 'Eva Horáková', unit: 'Unit B', profile: PRODUCTION_FIRST },
  // A developer/showroom leader account with a runtime switch in the header to unlock all published missions and games.
  { role: 'leader', id: 'user-dev', prefix: 'APP_DEV', displayName: 'Max Mustermann (dev)', unit: 'Unit A', profile: OFFICE_FIRST, canUnlockAll: true },
];

const DEFAULTS = {
  APP_MENTOR_USER: 'mentor', APP_MENTOR_PASSWORD: 'changeme', APP_DEMO_USER: 'demo', APP_DEMO_PASSWORD: 'changeme',
  APP_MEISTER_USER: 'meister', APP_MEISTER_PASSWORD: 'changeme',
  APP_DEV_USER: 'dev', APP_DEV_PASSWORD: 'changeme',
} as Record<string, string>;

export function buildSeedUsers(env: Record<string, string | undefined>): StoredUser[] {
  const value = (name: string) => env[name] ?? DEFAULTS[name];
  const missing = SEED_ACCOUNTS.flatMap(({ prefix }) =>
    [`${prefix}_USER`, `${prefix}_PASSWORD`].filter((name) => !value(name)));
  if (missing.length) throw new Error(`Missing in .env: ${missing.join(', ')}. See .env.example.`);

  const usernames = SEED_ACCOUNTS.map(({ prefix }) => value(`${prefix}_USER`));
  if (new Set(usernames).size !== usernames.length) throw new Error('Each test login needs its own username.');

  return SEED_ACCOUNTS.map(({ role, prefix, displayName, unit, meetingRoles, id, profile, canUnlockAll }) => ({
    id: id ?? `user-${role}`,
    username: value(`${prefix}_USER`)!,
    role,
    displayName,
    ...(unit ? { unit } : {}),
    ...(meetingRoles ? { meetingRoles } : {}),
    ...(profile ? { profile } : {}),
    ...(canUnlockAll ? { canUnlockAll: true, unlockAll: false } : {}),
    passwordHash: hashPassword(value(`${prefix}_PASSWORD`)!),
  }));
}
