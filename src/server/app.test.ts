import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { buildSeedUsers } from './seed';

const usersFile = join(mkdtempSync(join(tmpdir(), 'users-')), 'users.json');
writeFileSync(usersFile, JSON.stringify(buildSeedUsers({
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'pw',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'pw',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'pw',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'pw',
})));

const server = createApp({ journeysDir: 'config/journeys', usersFile, secret: 'test-secret' }).listen(0);
let base = '';
beforeAll(() => { base = `http://localhost:${(server.address() as AddressInfo).port}`; });
afterAll(() => { server.close(); });

const login = (username: string, password: string) =>
  fetch(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });

describe('API', () => {
  it.each(['leader', 'hr', 'manager', 'admin'])('logs in %s and returns the role without the hash', async (role) => {
    const res = await login(role, 'pw');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.role).toBe(role);
    expect(JSON.stringify(body)).not.toContain('scrypt');
  });

  it('rejects a wrong password', async () => {
    expect((await login('leader', 'nope')).status).toBe(401);
  });

  it('returns the current user for a valid token only', async () => {
    const { token } = await (await login('hr', 'pw')).json();
    const me = await fetch(`${base}/api/me`, { headers: { authorization: `Bearer ${token}` } });
    expect((await me.json()).role).toBe('hr');
    expect((await fetch(`${base}/api/me`)).status).toBe(401);
  });

  it('serves the sample journey and 404s unknown or unsafe ids', async () => {
    const res = await fetch(`${base}/api/journeys/sample`);
    expect(res.status).toBe(200);
    expect((await res.json()).missions.length).toBeGreaterThan(10);
    expect((await fetch(`${base}/api/journeys/nope`)).status).toBe(404);
    expect((await fetch(`${base}/api/journeys/..%2F.env`)).status).toBe(404);
  });

  it('lists journeys', async () => {
    const list = await (await fetch(`${base}/api/journeys`)).json();
    expect(list.map((j: { id: string }) => j.id)).toContain('sample');
  });
});
