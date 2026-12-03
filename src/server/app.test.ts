import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { buildSeedUsers } from './seed';
import { readEvents } from './storage';
import { knowledge } from './test-knowledge';

const usersFile = join(mkdtempSync(join(tmpdir(), 'users-')), 'users.json');
writeFileSync(usersFile, JSON.stringify(buildSeedUsers({
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'pw',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'pw',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'pw',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'pw',
})));

const eventsFile = join(mkdtempSync(join(tmpdir(), 'events-')), 'events.jsonl');
const progressFile = join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');
// Copy of the sample journey only, so admin writes in tests never touch config/ and other journeys cannot collide.
const journeysDir = mkdtempSync(join(tmpdir(), 'journeys-'));
copyFileSync('config/journeys/sample.json', join(journeysDir, 'sample.json'));
const knowledgeFile = join(mkdtempSync(join(tmpdir(), 'knowledge-')), 'knowledge.json');
writeFileSync(knowledgeFile, JSON.stringify(knowledge));
const server = createApp({
  journeysDir, usersFile, progressFile, eventsFile, secret: 'test-secret',
  assistant: { knowledgeFile, llm: { models: ['m'] }, system: 'Answer in {{language}}.', rateLimit: { max: 3, windowMs: 60_000 } },
}).listen(0);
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
});

describe('assistant API', () => {
  const ask = async (user: string | null, body: unknown) => {
    const token = user ? (await (await login(user, 'pw')).json()).token : null;
    return fetch(`${base}/api/assistant`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  };

  it('needs a token', async () => {
    expect((await ask(null, { question: 'vacation?', locale: 'en' })).status).toBe(401);
  });

  it('rejects an empty question, an unknown locale and a too long question', async () => {
    expect((await ask('leader', { question: ' ', locale: 'en' })).status).toBe(400);
    expect((await ask('leader', { question: 'vacation?', locale: 'de' })).status).toBe(400);
    expect((await ask('leader', { question: 'x'.repeat(501), locale: 'en' })).status).toBe(400);
  });

  it('answers from the knowledge base without a key', async () => {
    const res = await ask('hr', { question: 'When do we plan vacation?', locale: 'en' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ mode: 'retrieval', sources: [{ id: 'vacation/slide-2' }] });
  });

  it('limits questions per user', async () => {
    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await ask('manager', { question: 'vacation?', locale: 'en' })).status);
    expect(statuses).toEqual([200, 200, 200, 429]);
    expect((await ask('admin', { question: 'vacation?', locale: 'en' })).status).toBe(200);
  });
});

describe('AI mission builder API', () => {
  const as = async (role: string) => ({ authorization: `Bearer ${(await (await login(role, 'pw')).json()).token}`, 'content-type': 'application/json' });
  const draft = async (role: string, body: unknown) =>
    fetch(`${base}/api/admin/drafts`, { method: 'POST', headers: await as(role), body: JSON.stringify(body) });

  it('lists source sentences for admin and hr only', async () => {
    const list = await (await fetch(`${base}/api/admin/sources`, { headers: await as('hr') })).json();
    expect(list[0]).toMatchObject({ id: 'vacation/slide-2', label: 'Label vacation/slide-2' });
    expect(list[0].sentences[0]).toBe('Plan the team vacation in January.');
    expect((await fetch(`${base}/api/admin/sources`, { headers: await as('leader') })).status).toBe(403);
  });

  it('drafts a mission without saving it, and refuses leaders and bad input', async () => {
    const before = readFileSync(join(journeysDir, 'sample.json'), 'utf8');
    const res = await draft('admin', { sourceId: 'vacation/slide-2', sentenceIndex: 0, type: 'quiz' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ type: 'quiz', status: 'draft', origin: 'ai', sources: ['vacation/slide-2'] });
    expect(readFileSync(join(journeysDir, 'sample.json'), 'utf8')).toBe(before);
    expect((await draft('leader', { sourceId: 'vacation/slide-2', sentenceIndex: 0, type: 'quiz' })).status).toBe(403);
    expect((await draft('admin', { sourceId: 'vacation/slide-2', sentenceIndex: 9, type: 'quiz' })).status).toBe(404);
    expect((await draft('admin', { sourceId: 'nope', sentenceIndex: 0, type: 'quiz' })).status).toBe(404);
    expect((await draft('admin', { sourceId: 'vacation/slide-2', type: 'quiz' })).status).toBe(400);
    expect((await draft('admin', { sourceId: 'vacation/slide-2', sentenceIndex: 0, fact: 'Leaders meet their HRBP.', type: 'quiz' })).status).toBe(400);
    expect((await draft('admin', { sourceId: 'vacation/slide-2', sentenceIndex: 0, type: 'meeting' })).status).toBe(400);
  });

  it('accepts a one-sentence fact only', async () => {
    const fact = (f: string) => draft('hr', { sourceId: 'vacation/slide-2', fact: f, type: 'article' });
    expect((await fact('Leaders meet their HRBP in week one.')).status).toBe(200);
    expect((await fact('Leaders meet their HRBP in week one. They also meet a mentor.')).status).toBe(400);
  });

  it('limits drafts per user', async () => {
    // Independent of earlier tests: the test limit is 3 per minute, so a 429 comes within 4 calls and then stays.
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await draft('hr', { sourceId: 'vacation/slide-2', sentenceIndex: 0, type: 'article' })).status);
    expect(statuses.slice(-2)).toEqual([429, 429]);
    expect(statuses.filter((s) => s === 200).length).toBeLessThanOrEqual(3);
    // Unknown sources are refused before the limit, so they do not use it up and still say 404.
    expect((await draft('hr', { sourceId: 'nope', sentenceIndex: 0, type: 'article' })).status).toBe(404);
  });
});
