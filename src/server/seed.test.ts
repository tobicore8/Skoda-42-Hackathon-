import { describe, expect, it } from 'vitest';
import { verifyPassword } from './auth';
import { buildSeedUsers } from './seed';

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
    expect(users.map((u) => u.role)).toEqual(['leader', 'hr', 'manager', 'admin', 'leader', 'leader', 'leader']);
    const hr = users.find((u) => u.role === 'hr')!;
    expect(hr.username).toBe('hr');
    expect(hr.passwordHash).not.toContain('p2');
    expect(verifyPassword('p2', hr.passwordHash)).toBe(true);
  });

  it('names every missing variable', () => {
    const { APP_HR_PASSWORD: _a, APP_MANAGER_USER: _b, ...partial } = env;
    expect(() => buildSeedUsers(partial)).toThrow(/APP_HR_PASSWORD, APP_MANAGER_USER/);
  });

  it('rejects two roles with the same username', () => {
    expect(() => buildSeedUsers({ ...env, APP_HR_USER: 'leader' })).toThrow(/own username/);
  });
});
