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

const progressFile = join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');
const server = createApp({ journeysDir: 'config/journeys', usersFile, progressFile, secret: 'test-secret' }).listen(0);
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

describe('progress API', () => {
  const tokenFor = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
  const get = (path: string, token?: string) =>
    fetch(`${base}${path}`, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  const complete = (token: string, body: unknown) =>
    fetch(`${base}/api/progress/complete`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });

  it('needs a token and a known journey', async () => {
    expect((await get('/api/progress/sample')).status).toBe(401);
    expect((await get('/api/progress/nope', await tokenFor('leader'))).status).toBe(404);
  });

  it('starts with empty progress and the first mission as next', async () => {
    const body = await (await get('/api/progress/sample', await tokenFor('manager'))).json();
    expect(body.progress).toMatchObject({ userId: 'user-manager', journeyId: 'sample', completed: {} });
    expect(body.state.next).toBe('article-welcome');
  });

  it('completes an open mission, saves it and unlocks the next one', async () => {
    const token = await tokenFor('leader');
    const res = await complete(token, { journeyId: 'sample', missionId: 'article-welcome', seconds: 30 });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.progress.completed['article-welcome'].seconds).toBe(30);
    expect(body.progress.xp).toBe(10);
    expect(body.progress.badges).toEqual(['first-mission']);
    expect(body.progress.streakDays).toBe(1);
    expect(body.state.next).toBe('video-why-rest-matters');
    const again = await (await get('/api/progress/sample', token)).json();
    expect(again.progress.completed).toHaveProperty('article-welcome');
  });

  it('keeps progress per user', async () => {
    const body = await (await get('/api/progress/sample', await tokenFor('hr'))).json();
    expect(body.progress.completed).toEqual({});
  });

  it('rejects a locked mission with 409 and an unknown one with 404', async () => {
    const token = await tokenFor('admin');
    expect((await complete(token, { journeyId: 'sample', missionId: 'meeting-hrbp', seconds: 5 })).status).toBe(409);
    expect((await complete(token, { journeyId: 'sample', missionId: 'nope', seconds: 5 })).status).toBe(404);
    expect((await complete(token, { journeyId: 'nope', missionId: 'article-welcome', seconds: 5 })).status).toBe(404);
  });

  it('rejects a malformed body with 400', async () => {
    const token = await tokenFor('admin');
    expect((await complete(token, { journeyId: 'sample', missionId: 'article-welcome', seconds: -1 })).status).toBe(400);
    expect((await complete(token, { journeyId: 'sample', missionId: 'article-welcome', seconds: 5, score: 2 })).status).toBe(400);
  });

  describe('profile', () => {
    it('stores the answers, filters the path and marks the profile as set', async () => {
      const token = (await (await login('manager', 'pw')).json()).token as string;
      const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };
      const before = await (await fetch(`${base}/api/progress/sample`, { headers })).json();
      expect(before.profileSet).toBe(false);
      const ids = (b: { state: { levels: { missions: { id: string }[]; test: { id: string }[] }[] } }) =>
        b.state.levels.flatMap((l) => [...l.missions, ...l.test]).map((m) => m.id);
      expect(ids(before)).not.toContain('scenario-meister');
      const res = await fetch(`${base}/api/profile/sample`, { method: 'PUT', headers, body: JSON.stringify({ experience: 'first', environment: 'production' }) });
      const after = await res.json();
      expect(after.profileSet).toBe(true);
      expect(after.progress.profile.environment).toBe('production');
      expect(ids(after).length).toBeGreaterThan(ids(before).length);
    });

    it('rejects an invalid profile', async () => {
      const token = (await (await login('manager', 'pw')).json()).token as string;
      const res = await fetch(`${base}/api/profile/sample`, { method: 'PUT', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ experience: 'x' }) });
      expect(res.status).toBe(400);
    });
  });
});
