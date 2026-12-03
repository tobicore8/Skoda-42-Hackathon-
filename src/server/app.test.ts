import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { buildSeedUsers } from './seed';
import { readEvents } from './storage';

const usersFile = join(mkdtempSync(join(tmpdir(), 'users-')), 'users.json');
const seededUsers = buildSeedUsers({
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'pw',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'pw',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'pw',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'pw',
});
const leader = seededUsers.find((user) => user.role === 'leader')!;
writeFileSync(usersFile, JSON.stringify([
  ...seededUsers,
  { ...leader, id: 'user-leader-2', username: 'leader2', displayName: 'Second Test Leader' },
]));

const eventsFile = join(mkdtempSync(join(tmpdir(), 'events-')), 'events.jsonl');
const progressFile = join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');
// Copy of the sample journey only, so admin writes in tests never touch config/ and other journeys cannot collide.
const journeysDir = mkdtempSync(join(tmpdir(), 'journeys-'));
copyFileSync('config/journeys/sample.json', join(journeysDir, 'sample.json'));
const server = createApp({ journeysDir, usersFile, progressFile, eventsFile, secret: 'test-secret' }).listen(0);
let base = '';
beforeAll(() => { base = `http://localhost:${(server.address() as AddressInfo).port}`; });
afterAll(() => { server.close(); });

const login = (username: string, password: string) =>
  fetch(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
const tokenFor = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
const authGet = async (path: string, user: string) =>
  fetch(`${base}${path}`, { headers: { authorization: `Bearer ${await tokenFor(user)}` } });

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

  it('requires login to serve the sample journey and 404s unknown or unsafe ids', async () => {
    expect((await fetch(`${base}/api/journeys/sample`)).status).toBe(401);
    const res = await authGet('/api/journeys/sample', 'leader');
    expect(res.status).toBe(200);
    expect((await res.json()).missions.length).toBeGreaterThan(10);
    expect((await authGet('/api/journeys/nope', 'leader')).status).toBe(404);
    expect((await authGet('/api/journeys/..%2F.env', 'leader')).status).toBe(404);
  });

  it('lists journeys for every signed-in role', async () => {
    for (const role of ['leader', 'hr', 'manager', 'admin']) {
      const list = await (await authGet('/api/journeys', role)).json();
      expect(list.map((j: { id: string }) => j.id)).toContain('sample');
    }
    expect((await fetch(`${base}/api/journeys`)).status).toBe(401);
  });
});

describe('progress API', () => {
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

  it.each(['hr', 'manager', 'admin'])('forbids progress for %s', async (role) => {
    expect((await get('/api/progress/sample', await tokenFor(role))).status).toBe(403);
    expect((await complete(await tokenFor(role), { journeyId: 'sample', missionId: 'article-welcome', seconds: 30 })).status).toBe(403);
  });

  it('starts with empty progress and the first mission as next', async () => {
    const body = await (await get('/api/progress/sample', await tokenFor('leader'))).json();
    expect(body.progress).toMatchObject({ userId: 'user-leader', journeyId: 'sample', completed: {} });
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
    const body = await (await get('/api/progress/sample', await tokenFor('leader2'))).json();
    expect(body.progress.completed).toEqual({});
  });

  it('rejects a locked mission with 409 and an unknown one with 404', async () => {
    const token = await tokenFor('leader');
    expect((await complete(token, { journeyId: 'sample', missionId: 'meeting-hrbp', seconds: 5 })).status).toBe(409);
    expect((await complete(token, { journeyId: 'sample', missionId: 'nope', seconds: 5 })).status).toBe(404);
    expect((await complete(token, { journeyId: 'nope', missionId: 'article-welcome', seconds: 5 })).status).toBe(404);
  });

  it('rejects a malformed body with 400', async () => {
    const token = await tokenFor('leader');
    expect((await complete(token, { journeyId: 'sample', missionId: 'article-welcome', seconds: -1 })).status).toBe(400);
    expect((await complete(token, { journeyId: 'sample', missionId: 'article-welcome', seconds: 5, score: 2 })).status).toBe(400);
  });

  describe('notes', () => {
    const tokenOf = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
    const put = (token: string, id: string, text: string) =>
      fetch(`${base}/api/notes/sample/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ text }) });
    const get = (token: string, id: string) =>
      fetch(`${base}/api/notes/sample/${id}`, { headers: { authorization: `Bearer ${token}` } }).then((r) => r.json());

    it('saves a reflection privately and rejects a too short one', async () => {
      const leader = await tokenOf('leader');
      expect((await put(leader, 'reflect-first-month', 'short')).status).toBe(400);
      expect((await put(leader, 'reflect-first-month', 'x'.repeat(80))).status).toBe(200);
      expect((await get(leader, 'reflect-first-month')).text).toHaveLength(80);
      expect((await get(await tokenOf('leader2'), 'reflect-first-month')).text).toBe('');
      expect((await fetch(`${base}/api/notes/sample/reflect-first-month`, { headers: { authorization: `Bearer ${await tokenOf('hr')}` } })).status).toBe(403);
    });

    it('only accepts notes for reflect and action missions', async () => {
      expect((await put(await tokenOf('leader'), 'quiz-team-basics', 'x'.repeat(100))).status).toBe(404);
    });
  });
});

describe('admin journey API', () => {
  const sample = JSON.parse(readFileSync('config/journeys/sample.json', 'utf8'));
  const tokenFor = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
  const send = (method: 'PUT' | 'POST', path: string, body: unknown, token?: string) =>
    fetch(`${base}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });

  it('needs a token and the admin role', async () => {
    expect((await send('PUT', '/api/journeys/sample', sample)).status).toBe(401);
    expect((await send('PUT', '/api/journeys/sample', sample, await tokenFor('hr'))).status).toBe(403);
    expect((await send('POST', '/api/journeys', sample, await tokenFor('leader'))).status).toBe(403);
  });

  it('replaces a journey, keeps a .bak and serves the new version', async () => {
    const changed = { ...sample, title: { en: 'Changed', cs: 'Změněno' } };
    const res = await send('PUT', '/api/journeys/sample', changed, await tokenFor('admin'));
    expect(res.status).toBe(200);
    expect((await res.json()).title.en).toBe('Changed');
    expect((await (await authGet('/api/journeys/sample', 'admin')).json()).title.en).toBe('Changed');
    expect(existsSync(join(journeysDir, 'sample.json.bak'))).toBe(true);
  });

  it('rejects an invalid journey with a readable message and keeps the file', async () => {
    const before = readFileSync(join(journeysDir, 'sample.json'), 'utf8');
    const res = await send('PUT', '/api/journeys/sample', { ...sample, levels: 'nope' }, await tokenFor('admin'));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('invalid_journey');
    expect(body.message).toContain('levels');
    expect(readFileSync(join(journeysDir, 'sample.json'), 'utf8')).toBe(before);
  });

  it('rejects an id mismatch and 404s an unknown journey on PUT', async () => {
    const token = await tokenFor('admin');
    expect((await send('PUT', '/api/journeys/sample', { ...sample, id: 'other' }, token)).status).toBe(400);
    expect((await send('PUT', '/api/journeys/nope', { ...sample, id: 'nope' }, token)).status).toBe(404);
  });

  it('creates a journey, then refuses a duplicate or an unsafe id', async () => {
    const token = await tokenFor('admin');
    const res = await send('POST', '/api/journeys', { ...sample, id: 'test-journey' }, token);
    expect(res.status).toBe(201);
    expect((await authGet('/api/journeys/test-journey', 'admin')).status).toBe(200);
    expect((await send('POST', '/api/journeys', { ...sample, id: 'test-journey' }, token)).status).toBe(409);
    expect((await send('POST', '/api/journeys', { ...sample, id: '../evil' }, token)).status).toBe(400);
  });

  it('refuses a new id that another file already uses', async () => {
    writeFileSync(join(journeysDir, 'renamed.json'), JSON.stringify({ ...sample, id: 'taken' }));
    expect((await send('POST', '/api/journeys', { ...sample, id: 'taken' }, await tokenFor('admin'))).status).toBe(409);
  });

  it('answers malformed JSON with a JSON 400, not an HTML page', async () => {
    const res = await fetch(`${base}/api/journeys`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${await tokenFor('admin')}` },
      body: '{ not json',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'bad_request' });
  });

  describe('events', () => {
    const post = (token: string, body: unknown) =>
      fetch(`${base}/api/events`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body) });

    it('logs a login and stores a rating with the user id from the token', async () => {
      const { token, user } = await (await login('leader', 'pw')).json();
      expect(readEvents(eventsFile).some((e) => e.type === 'login' && e.userId === user.id)).toBe(true);
      const res = await post(token, { type: 'rating', missionId: 'quiz-team-basics', userId: 'someone-else', payload: { rating: -1, comment: 'too long' } });
      expect(res.status).toBe(201);
      const last = readEvents(eventsFile).at(-1)!;
      expect(last).toMatchObject({ type: 'rating', userId: user.id, missionId: 'quiz-team-basics' });
    });

    it('rejects events the client may not send, bad ratings, wrong roles and missing tokens', async () => {
      const { token } = await (await login('leader', 'pw')).json();
      expect((await post(token, { type: 'level_passed', levelId: 'x' })).status).toBe(400);
      expect((await post(token, { type: 'rating', payload: { rating: 5 } })).status).toBe(400);
      expect((await post(await tokenFor('hr'), { type: 'mission_started' })).status).toBe(403);
      expect((await post('bad', { type: 'mission_started' })).status).toBe(401);
    });
  });
});
