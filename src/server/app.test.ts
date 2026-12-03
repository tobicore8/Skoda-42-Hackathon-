import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { buildSeedUsers } from './seed';
import { readEvents } from './storage';

const usersFile = join(mkdtempSync(join(tmpdir(), 'users-')), 'users.json');
writeFileSync(usersFile, JSON.stringify(buildSeedUsers({
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'pw',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'pw',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'pw',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'pw',
  APP_MENTOR_USER: 'mentor', APP_MENTOR_PASSWORD: 'pw',
})));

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
      expect((await get(await tokenOf('hr'), 'reflect-first-month')).text).toBe('');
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
    expect((await (await fetch(`${base}/api/journeys/sample`)).json()).title.en).toBe('Changed');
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
    expect((await fetch(`${base}/api/journeys/test-journey`)).status).toBe(200);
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

    it('rejects events the client may not send, bad ratings and missing tokens', async () => {
      const { token } = await (await login('leader', 'pw')).json();
      expect((await post(token, { type: 'level_passed', levelId: 'x' })).status).toBe(400);
      expect((await post(token, { type: 'rating', payload: { rating: 5 } })).status).toBe(400);
      expect((await post('bad', { type: 'mission_started' })).status).toBe(401);
    });
  });

  describe('meeting', () => {
    const auth = (token: string) => ({ 'content-type': 'application/json', authorization: `Bearer ${token}` });
    const tok = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
    const verify = (token: string, body: object) =>
      fetch(`${base}/api/meeting/verify`, { method: 'POST', headers: auth(token), body: JSON.stringify({ journeyId: 'sample', missionId: 'meeting-hrbp', ...body }) });
    const complete = (token: string) =>
      fetch(`${base}/api/progress/complete`, { method: 'POST', headers: auth(token), body: JSON.stringify({ journeyId: 'sample', missionId: 'meeting-hrbp', seconds: 0 }) });

    // Completes lessons in order until the meeting mission is the next one.
    const reachMeeting = async (token: string) => {
      for (let guard = 0; guard < 30; guard++) {
        const { state } = await (await fetch(`${base}/api/progress/sample`, { headers: auth(token) })).json();
        if (state.next === 'meeting-hrbp' || !state.next) return;
        await fetch(`${base}/api/progress/complete`, { method: 'POST', headers: auth(token), body: JSON.stringify({ journeyId: 'sample', missionId: state.next, seconds: 1 }) });
      }
    };

    it('cannot complete a meeting without verification', async () => {
      const token = await tok('manager');
      await reachMeeting(token);
      expect((await complete(token)).status).toBe(403);
    });

    it('verifies by QR scan, then the mission can be completed', async () => {
      const leader = await tok('leader');
      await reachMeeting(leader);
      const hr = await (await fetch(`${base}/api/meeting/token`, { headers: auth(await tok('hr')) })).json();
      expect(hr.qr).toMatch(/^SKODA-MEET:user-hr:/);
      expect((await verify(leader, { scanned: `${hr.qr}x` })).status).toBe(400);
      const ok = await verify(leader, { scanned: hr.qr });
      expect(ok.status).toBe(200);
      expect((await complete(leader)).status).toBe(200);
      expect(readEvents(eventsFile).some((e) => e.type === 'meeting_verified' && e.missionId === 'meeting-hrbp')).toBe(true);
    });

    it('verifies by 6-digit code and rejects the wrong person', async () => {
      const admin = await tok('admin');
      await reachMeeting(admin);
      const mentor = await (await fetch(`${base}/api/meeting/token`, { headers: auth(await tok('mentor')) })).json();
      expect((await verify(admin, { scanned: mentor.qr })).status).toBe(403); // a mentor is not an HRBP
      const hr = await (await fetch(`${base}/api/meeting/token`, { headers: auth(await tok('hr')) })).json();
      expect((await verify(admin, { code: hr.code })).status).toBe(200);
      expect((await verify(admin, { code: '000000' })).status).toBe(400);
    });
  });
});
