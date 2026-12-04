import { describe, expect, it } from 'vitest';
import { verifyPassword } from './auth';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buildCohort } from './cohort';
import { buildSeedUsers, SEED_ACCOUNTS } from './seed';
import { readJourney } from './storage';

const env = {
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'p1',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'p2',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'p3',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'p4',
};

describe('buildSeedUsers', () => {
  it('gives every test leader the profile HR would set', () => {
    const profiles = Object.fromEntries(buildSeedUsers(env).filter((u) => u.role === 'leader').map((u) => [u.id, u.profile]));
    expect(profiles['user-leader']).toEqual({ experience: 'first', environment: 'office' });
    expect(profiles['user-meister']).toEqual({ experience: 'first', environment: 'production' });
    expect(profiles['user-demo']).toEqual({ experience: 'first', environment: 'production' });
  });

  it('creates one login per role with hashed passwords', () => {
    const users = buildSeedUsers(env);
    expect(users.map((u) => u.role)).toEqual(['leader', 'hr', 'manager', 'admin', 'leader', 'leader', 'leader', 'leader']);
    const hr = users.find((u) => u.role === 'hr')!;
    expect(hr.username).toBe('hr');
    expect(hr.passwordHash).not.toContain('p2');
    expect(verifyPassword('p2', hr.passwordHash)).toBe(true);
    const dev = users.find((u) => u.id === 'user-dev')!;
    expect(dev.username).toBe('dev');
    expect(dev.canUnlockAll).toBe(true);
    expect(dev.unlockAll).toBe(false);
    expect(users.filter((u) => u.canUnlockAll).map((u) => u.id)).toEqual(['user-dev']);
  });

  it('names every missing variable', () => {
    const { APP_HR_PASSWORD: _a, APP_MANAGER_USER: _b, ...partial } = env;
    expect(() => buildSeedUsers(partial)).toThrow(/APP_HR_PASSWORD, APP_MANAGER_USER/);
  });

  it('rejects two roles with the same username', () => {
    expect(() => buildSeedUsers({ ...env, APP_HR_USER: 'leader' })).toThrow(/own username/);
  });
});

describe('seeded display names (#131)', () => {
  const names = SEED_ACCOUNTS.map((a) => a.displayName);

  it('are realistic, invented names: unique and no placeholders like "Test Leader"', () => {
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name).not.toMatch(/^(Test|Demo|Dev) /);
  });

  it('do not share a first name with the synthetic cohort', () => {
    const cohortFirst = new Set(buildCohort(readJourney('config/journeys', 'sample')!).users.map((u) => u.displayName.split(' ')[0]));
    for (const name of names) expect(cohortFirst.has(name.split(' ')[0]), name).toBe(false);
  });

  it('do not share a first name with characters in the games and scenarios', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
      const path = join(dir, f);
      return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx|json)$/.test(f) ? [path] : [];
    });
    const text = [...files('src/web/src/runner'), ...files('src/modules')].map((f) => readFileSync(f, 'utf8')).join('\n');
    // The demo leader is the pitch persona Eva on purpose (docs/PERFECT_PITCH.md).
    for (const name of names.filter((n) => !n.startsWith('Eva '))) {
      const first = name.split(' ')[0];
      expect(new RegExp(`(^|[^\\p{L}])${first}([^\\p{L}]|$)`, 'u').test(text), name).toBe(false);
    }
  });
});
