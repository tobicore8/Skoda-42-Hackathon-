import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { JourneySchema, ProgressSchema } from '../shared/schemas';
import { createApp } from './app';
import { buildSeedUsers } from './seed';
import { readEvents } from './storage';
import { knowledge } from './test-knowledge';

const usersFile = join(mkdtempSync(join(tmpdir(), 'users-')), 'users.json');
const seededUsers = buildSeedUsers({
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'pw',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'pw',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'pw',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'pw',
  APP_MENTOR_USER: 'mentor', APP_MENTOR_PASSWORD: 'pw',
  APP_DEV_USER: 'dev', APP_DEV_PASSWORD: 'pw',
});
const leader = seededUsers.find((user) => user.role === 'leader')!;
writeFileSync(usersFile, JSON.stringify([
  ...seededUsers,
  { ...leader, id: 'user-leader-2', username: 'leader2', displayName: 'Second Test Leader' },
  { ...leader, id: 'user-leader-3', username: 'leader3', displayName: 'Third Test Leader' },
  { ...leader, id: 'user-leader-4', username: 'leader4', displayName: 'Fourth Test Leader' },
  { ...leader, id: 'user-leader-5', username: 'leader5', displayName: 'Fifth Test Leader' },
  { ...leader, id: 'user-leader-6', username: 'leader6', displayName: 'Sixth Test Leader' },
]));

const eventsFile = join(mkdtempSync(join(tmpdir(), 'events-')), 'events.jsonl');
const progressFile = join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');
// Copy of the sample journey only, so admin writes in tests never touch config/ and other journeys cannot collide.
const journeysDir = mkdtempSync(join(tmpdir(), 'journeys-'));
copyFileSync('config/journeys/sample.json', join(journeysDir, 'sample.json'));
// Same journey with one draft quiz and one hidden article, to check what leaders receive.
const withDrafts = JSON.parse(readFileSync('config/journeys/sample.json', 'utf8'));
withDrafts.id = 'drafts';
withDrafts.missions.find((m: { id: string }) => m.id === 'quiz-team-basics').status = 'draft';
withDrafts.missions.find((m: { id: string }) => m.id === 'article-welcome').hidden = true;
writeFileSync(join(journeysDir, 'drafts.json'), JSON.stringify(withDrafts));
const knowledgeFile = join(mkdtempSync(join(tmpdir(), 'knowledge-')), 'knowledge.json');
writeFileSync(knowledgeFile, JSON.stringify(knowledge));
const server = createApp({
  journeysDir, usersFile, progressFile, eventsFile, secret: 'test-secret',
  assistant: { knowledgeFile, llm: { models: ['m'] }, system: 'Answer in {{language}}.', rateLimit: { max: 3, windowMs: 60_000 } },
}).listen(0);
let base = '';
beforeAll(() => { base = `http://localhost:${(server.address() as AddressInfo).port}`; });
afterAll(() => { server.close(); });
afterEach(() => { vi.restoreAllMocks(); }); // silenced console.error must not hide later failures

const login = (username: string, password: string) =>
  fetch(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
const tokenFor = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
const getAs = async (path: string, user: string) =>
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

  it('answers 429 after 10 tries a minute for one username, other users still log in', async () => {
    for (let i = 0; i < 10; i++) expect((await login('leader6', 'nope')).status).toBe(401);
    const blocked = await login('leader6', 'pw');
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({ error: 'rate_limited' });
    expect((await login('hr', 'pw')).status).toBe(200);
  });

  it('does not lock out a user who logs in often with the right password', async () => {
    for (let i = 0; i < 12; i++) expect((await login('leader3', 'pw')).status).toBe(200);
  });

  it('returns the current user for a valid token only', async () => {
    const { token } = await (await login('hr', 'pw')).json();
    const me = await fetch(`${base}/api/me`, { headers: { authorization: `Bearer ${token}` } });
    expect((await me.json()).role).toBe('hr');
    expect((await fetch(`${base}/api/me`)).status).toBe(401);
  });

  it('requires login to serve the sample journey and 404s unknown or unsafe ids', async () => {
    expect((await fetch(`${base}/api/journeys/sample`)).status).toBe(401);
    const res = await getAs('/api/journeys/sample', 'leader');
    expect(res.status).toBe(200);
    expect((await res.json()).missions.length).toBeGreaterThan(10);
    expect((await getAs('/api/journeys/nope', 'leader')).status).toBe(404);
    expect((await getAs('/api/journeys/..%2F.env', 'leader')).status).toBe(404);
  });

  it('lists journeys for every signed-in role', async () => {
    for (const role of ['leader', 'hr', 'manager', 'admin']) {
      const list = await (await getAs('/api/journeys', role)).json();
      expect(list.map((j: { id: string }) => j.id)).toContain('sample');
    }
    expect((await fetch(`${base}/api/journeys`)).status).toBe(401);
  });

  it('needs a login to read journeys', async () => {
    expect((await fetch(`${base}/api/journeys`)).status).toBe(401);
    expect((await fetch(`${base}/api/journeys/sample`)).status).toBe(401);
  });

  it.each(['leader', 'manager'])('hides drafts and hidden missions from %s', async (role) => {
    const journey = await (await getAs('/api/journeys/drafts', role)).json();
    const text = JSON.stringify(journey);
    expect(text).not.toContain('quiz-team-basics');
    expect(text).not.toContain('article-welcome');
    expect(journey.levels[0].missionIds[0]).toBe('video-why-rest-matters');
  });

  it.each(['admin', 'hr'])('shows drafts and hidden missions to %s', async (role) => {
    const journey = await (await getAs('/api/journeys/drafts', role)).json();
    expect(journey.missions.map((m: { id: string }) => m.id)).toEqual(expect.arrayContaining(['quiz-team-basics', 'article-welcome']));
    expect(journey.levels[0].missionIds).toContain('quiz-team-basics');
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

  it('takes a new leader from login to the first completed sample mission', async () => {
    const signedIn = await login('leader', 'pw');
    expect(signedIn.status).toBe(200);
    const { token, user } = await signedIn.json();
    expect(user.role).toBe('leader');

    const published = await get('/api/journeys/sample', token);
    expect(published.status).toBe(200);
    const journey = JourneySchema.parse(await published.json());
    expect(journey.levels).toHaveLength(1);
    const [level] = journey.levels;
    expect(level.finalTest.missionIds).toContain('quiz-level-1-test');
    const [first, next] = level.missionIds;
    expect(journey.missions.find(({ id }) => id === first)).toMatchObject({ id: 'article-welcome', type: 'article' });

    const initial = await get('/api/progress/sample', token);
    expect(initial.status).toBe(200);
    // No onboarding questions: the profile is the one HR set for this leader (seeded: first-time, office).
    const profile = { experience: 'first', environment: 'office' };
    expect(await initial.json()).toMatchObject({ progress: { profile }, state: { next: first } });

    const res = await complete(token, { journeyId: journey.id, missionId: first, seconds: 30 });
    expect(res.status).toBe(200);
    const body = await res.json();
    const progress = ProgressSchema.parse(body.progress);
    expect(progress.completed[first].seconds).toBe(30);
    expect(progress.xp).toBe(10);
    expect(progress.badges).toEqual(['first-mission']);
    expect(progress.streakDays).toBe(1);
    expect(body.state.next).toBe(next);

    const reloaded = await get('/api/progress/sample', token);
    expect(reloaded.status).toBe(200);
    expect(await reloaded.json()).toMatchObject({
      progress: { profile, xp: 10, completed: { [first]: { seconds: 30 } } },
      state: { next },
    });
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

  it('allows later missions in unlockAll mode while keeping drafts, hidden missions and meetings protected', async () => {
    const devProgressFile = join(mkdtempSync(join(tmpdir(), 'dev-progress-')), 'progress.json');
    const devServer = createApp({
      journeysDir, usersFile, progressFile: devProgressFile, secret: 'test-secret', unlockAll: true,
      assistant: { knowledgeFile, llm: { models: ['m'] }, system: 'Answer in {{language}}.' },
    }).listen(0);
    const devBase = `http://localhost:${(devServer.address() as AddressInfo).port}`;
    try {
      const loginRes = await fetch(`${devBase}/api/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'leader', password: 'pw' }),
      });
      const { token } = await loginRes.json();
      const postComplete = (body: object) => fetch(`${devBase}/api/progress/complete`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });

      const progressRes = await fetch(`${devBase}/api/progress/sample`, { headers: { authorization: `Bearer ${token}` } });
      const state = (await progressRes.json()).state;
      expect(state.levels.flatMap((level: { missions: unknown[]; test: unknown[] }) => [...level.missions, ...level.test])
        .every((mission: { status: string }) => mission.status === 'available')).toBe(true);

      expect((await postComplete({ journeyId: 'sample', missionId: 'video-why-rest-matters', seconds: 5 })).status).toBe(200);
      expect((await postComplete({ journeyId: 'sample', missionId: 'meeting-hrbp', seconds: 5 })).status).toBe(403);
      expect((await postComplete({ journeyId: 'drafts', missionId: 'quiz-team-basics', seconds: 5 })).status).toBe(404);
      expect((await postComplete({ journeyId: 'drafts', missionId: 'article-welcome', seconds: 5 })).status).toBe(404);
    } finally {
      await new Promise<void>((resolve, reject) => devServer.close((error) => error ? reject(error) : resolve()));
    }
  });

  it('lets the dev account toggle unlock-all mode at runtime and rejects other accounts with 403', async () => {
    const leaderToken = await tokenFor('leader');
    const leaderToggle = await fetch(`${base}/api/dev/unlock-all`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${leaderToken}` },
      body: JSON.stringify({ enabled: true }),
    });
    expect(leaderToggle.status).toBe(403);

    const devLogin = await (await login('dev', 'pw')).json();
    expect(devLogin.user.canUnlockAll).toBe(true);
    expect(devLogin.user.unlockAll).toBe(false);
    const devToken = devLogin.token as string;

    // With toggle off, later missions are locked as usual.
    expect((await complete(devToken, { journeyId: 'sample', missionId: 'video-why-rest-matters', seconds: 5 })).status).toBe(409);

    // Turning the switch ON unlocks all published missions for dev (but keeps drafts/hidden/meetings protected).
    const onRes = await fetch(`${base}/api/dev/unlock-all`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${devToken}` },
      body: JSON.stringify({ enabled: true }),
    });
    expect(onRes.status).toBe(200);
    expect(await onRes.json()).toEqual({ unlockAll: true });

    const meOn = await (await fetch(`${base}/api/me`, { headers: { authorization: `Bearer ${devToken}` } })).json();
    expect(meOn.unlockAll).toBe(true);

    const prog = await (await fetch(`${base}/api/progress/sample`, { headers: { authorization: `Bearer ${devToken}` } })).json();
    expect(prog.state.levels.flatMap((l: { missions: unknown[]; test: unknown[] }) => [...l.missions, ...l.test])
      .every((m: { status: string }) => m.status === 'available')).toBe(true);
    expect((await complete(devToken, { journeyId: 'sample', missionId: 'video-why-rest-matters', seconds: 5 })).status).toBe(200);
    expect((await complete(devToken, { journeyId: 'sample', missionId: 'meeting-hrbp', seconds: 5 })).status).toBe(403);
    expect((await complete(devToken, { journeyId: 'drafts', missionId: 'quiz-team-basics', seconds: 5 })).status).toBe(404);

    // Turning it back OFF restores normal progression for dev (and never affected regular leader).
    const offRes = await fetch(`${base}/api/dev/unlock-all`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${devToken}` },
      body: JSON.stringify({ enabled: false }),
    });
    expect(offRes.status).toBe(200);
    expect(await offRes.json()).toEqual({ unlockAll: false });
    expect((await complete(devToken, { journeyId: 'sample', missionId: 'quiz-team-basics', seconds: 5 })).status).toBe(409);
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
    expect((await (await getAs('/api/journeys/sample', 'leader')).json()).title.en).toBe('Changed');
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
    expect((await getAs('/api/journeys/test-journey', 'leader')).status).toBe(200);
    expect((await send('POST', '/api/journeys', { ...sample, id: 'test-journey' }, token)).status).toBe(409);
    expect((await send('POST', '/api/journeys', { ...sample, id: '../evil' }, token)).status).toBe(400);
  });

  it('refuses a journey whose level test has no shown mission, because that level could never be passed', async () => {
    const token = await tokenFor('admin');
    const stuck = structuredClone(sample);
    stuck.missions.find((m: { id: string }) => m.id === 'quiz-level-1-test').status = 'draft';
    for (const res of [await send('PUT', '/api/journeys/sample', stuck, token), await send('POST', '/api/journeys', { ...stuck, id: 'stuck' }, token)]) {
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toBe('level_without_test');
      expect(body.message).toContain('level-1');
    }
    expect(existsSync(join(journeysDir, 'stuck.json'))).toBe(false);
  });

  it('ignores a file whose id does not match its name, so it neither lists nor blocks that id', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    writeFileSync(join(journeysDir, 'renamed.json'), JSON.stringify({ ...sample, id: 'taken' }));
    const list = await (await getAs('/api/journeys', 'leader')).json();
    expect(list.map((j: { id: string }) => j.id)).not.toContain('taken');
    expect((await send('POST', '/api/journeys', { ...sample, id: 'taken' }, await tokenFor('admin'))).status).toBe(201);
    expect(JSON.parse(readFileSync(join(journeysDir, 'renamed.json'), 'utf8')).id).toBe('taken');
    for (const f of ['renamed.json', 'taken.json']) rmSync(join(journeysDir, f)); // shared folder: leave it as found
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

    it('accepts assistant_asked from quiz help, but no free text in it', async () => {
      const { token } = await (await login('leader', 'pw')).json();
      const payload = { missionId: 'quiz-team-basics', questionIndex: 0 };
      const event = { type: 'assistant_asked', missionId: payload.missionId, payload };
      expect((await post(token, event)).status).toBe(201);
      expect((await post(token, { ...event, payload: { ...payload, question: 'typed text' } })).status).toBe(400);
    });

    it('records one rating for a completed mission even when feedback is submitted twice', async () => {
      const { token, user } = await (await login('leader5', 'pw')).json();
      const missionId = 'article-welcome';
      const journeyId = 'sample';
      const event = { type: 'rating', missionId, payload: { journeyId, rating: -1 } };
      expect((await post(token, event)).status).toBe(409);
      expect((await send('POST', '/api/progress/complete', { journeyId, missionId, seconds: 15 }, token)).status).toBe(200);
      expect((await post(token, event)).status).toBe(201);
      expect((await post(token, { ...event, payload: { journeyId, rating: 1 } })).status).toBe(200);

      const ratings = readEvents(eventsFile).filter((entry) => entry.type === 'rating' && entry.userId === user.id);
      expect(ratings).toEqual([expect.objectContaining({ missionId, payload: { journeyId, rating: -1 } })]);
    });

    it('rejects events the client may not send, bad ratings, wrong roles and missing tokens', async () => {
      const { token } = await (await login('leader', 'pw')).json();
      expect((await post(token, { type: 'level_passed', levelId: 'x' })).status).toBe(400);
      expect((await post(token, { type: 'rating', payload: { rating: 5 } })).status).toBe(400);
      expect((await post(await tokenFor('hr'), { type: 'mission_started' })).status).toBe(403);
      expect((await post('bad', { type: 'mission_started' })).status).toBe(401);
    });
  });

  describe('management dashboard', () => {
    const get = async (user: string) => {
      const { token } = await (await login(user, 'pw')).json();
      return fetch(`${base}/api/dashboard/management`, { headers: { authorization: `Bearer ${token}` } });
    };

    it('is only for managers', async () => {
      expect((await get('leader')).status).toBe(403);
      expect((await get('hr')).status).toBe(403);
      expect((await get('manager')).status).toBe(200);
    });

    it('shows only units with at least 5 leaders and no names or ids', async () => {
      const body = await (await get('manager')).json();
      for (const unit of body.units) expect(unit.kpis.leaders).toBeGreaterThanOrEqual(body.k);
      const json = JSON.stringify(body);
      for (const user of JSON.parse(readFileSync(usersFile, 'utf8'))) {
        expect(json).not.toContain(user.id);
        expect(json).not.toContain(user.displayName);
      }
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
      const token = await tok('leader4');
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
      const admin = await tok('leader5');
      await reachMeeting(admin);
      const mentor = await (await fetch(`${base}/api/meeting/token`, { headers: auth(await tok('mentor')) })).json();
      expect((await verify(admin, { scanned: mentor.qr })).status).toBe(403); // a mentor is not an HRBP
      const hr = await (await fetch(`${base}/api/meeting/token`, { headers: auth(await tok('hr')) })).json();
      expect((await verify(admin, { code: hr.code })).status).toBe(200);
      expect((await verify(admin, { code: '000000' })).status).toBe(400);
    });

    it('is for leaders only', async () => {
      const hr = await (await fetch(`${base}/api/meeting/token`, { headers: auth(await tok('hr')) })).json();
      expect((await verify(await tok('admin'), { code: hr.code })).status).toBe(403);
    });

    it('limits guessing of the 6-digit code', async () => {
      const token = await tok('mentor');
      const codes = [];
      for (let i = 0; i < 11; i++) codes.push((await verify(token, { code: String(100000 + i) })).status);
      expect(codes.slice(0, 10).every((s) => s !== 429)).toBe(true);
      expect(codes[10]).toBe(429);
    });
  });

  describe('profile set by HR', () => {
    const json = { 'content-type': 'application/json' };
    const setProfile = async (as: string, userId: string, body: unknown) =>
      fetch(`${base}/api/hr/leaders/${userId}/profile`, { method: 'PUT', headers: { ...json, authorization: `Bearer ${await tokenFor(as)}` }, body: JSON.stringify(body) });
    const get = (path: string, token: string) => fetch(`${base}${path}`, { headers: { authorization: `Bearer ${token}` } });
    const ids = (b: { state: { levels: { missions: { id: string }[]; test: { id: string }[] }[] } }) =>
      b.state.levels.flatMap((l) => [...l.missions, ...l.test]).map((m) => m.id);

    it('filters the leader\'s path by the profile HR set', async () => {
      const before = await (await get('/api/progress/sample', await tokenFor('leader3'))).json();
      expect(before.progress.profile).toEqual({ experience: 'first', environment: 'office' });
      expect(ids(before)).not.toContain('scenario-meister');
      const res = await setProfile('hr', 'user-leader-3', { experience: 'first', environment: 'production' });
      expect(res.status).toBe(200);
      const after = await (await get('/api/progress/sample', await tokenFor('leader3'))).json();
      expect(after.progress.profile.environment).toBe('production');
      expect(ids(after)).toContain('scenario-meister');
      const detail = await (await get('/api/hr/leaders/user-leader-3?journeyId=sample', await tokenFor('hr'))).json();
      expect(detail.profile).toEqual({ experience: 'first', environment: 'production' });
    });

    it('only HR and admin set a profile', async () => {
      expect((await setProfile('leader', 'user-leader', { experience: 'first', environment: 'office' })).status).toBe(403);
      expect((await setProfile('manager', 'user-leader', { experience: 'first', environment: 'office' })).status).toBe(403);
      expect((await setProfile('admin', 'user-leader-3', { experience: 'first', environment: 'production' })).status).toBe(200);
    });

    it('rejects an invalid profile or an unknown leader', async () => {
      expect((await setProfile('hr', 'user-leader-3', { experience: 'x' })).status).toBe(400);
      expect((await setProfile('hr', 'user-hr', { experience: 'first', environment: 'office' })).status).toBe(404);
    });

    it('has no self-service profile route for leaders', async () => {
      const res = await fetch(`${base}/api/profile/sample`, { method: 'PUT', headers: { ...json, authorization: `Bearer ${await tokenFor('leader')}` }, body: JSON.stringify({ experience: 'first', environment: 'office' }) });
      expect(res.status).toBe(404);
    });
  });

  describe('level test', () => {
    it('fails, sends the leader back to review, then passes', async () => {
      const token = await tokenFor('leader2'); // progress is for leaders only (#32)
      const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };
      const complete = async (missionId: string, score?: number) =>
        (await fetch(`${base}/api/progress/complete`, { method: 'POST', headers, body: JSON.stringify({ journeyId: 'sample', missionId, seconds: 5, ...(score === undefined ? {} : { score }) }) })).json();
      const state = async () => (await (await fetch(`${base}/api/progress/sample`, { headers })).json()).state;

      // Walk through all lessons in order, scoring 1 where it applies.
      for (let guard = 0; guard < 30; guard++) {
        const next = (await state()).next as string | null;
        if (!next || next === 'quiz-level-1-test') break;
        if (next.startsWith('meeting-')) {
          // A meeting needs the other person's code first (#33).
          const hr = await (await fetch(`${base}/api/meeting/token`, { headers: { authorization: `Bearer ${await tokenFor('hr')}` } })).json();
          await fetch(`${base}/api/meeting/verify`, { method: 'POST', headers, body: JSON.stringify({ journeyId: 'sample', missionId: next, code: hr.code }) });
        }
        await complete(next);
      }
      const failed = await complete('quiz-level-1-test', 0.2);
      expect(failed.levelResult).toMatchObject({ passed: false, attempts: 1 });
      // The sample level uses onFail 'review': the lesson on the test's topic comes first, then the test again.
      const review = (await state()).levels[0].review as string[];
      expect(review.length).toBeGreaterThan(0);
      for (const id of review) await complete(id);
      expect((await state()).next).toBe('quiz-level-1-test');
      const passed = await complete('quiz-level-1-test', 1);
      expect(passed.levelResult).toMatchObject({ passed: true, attempts: 2 });
      expect(Object.values(passed.progress.levelResults)[0]).toMatchObject({ passed: true, attempts: 2 });
      expect(readEvents(eventsFile).filter((e) => e.type === 'level_failed' || e.type === 'level_passed').length).toBeGreaterThanOrEqual(2);
    });
  });
});

describe('server errors', () => {
  it('answers an unexpected error with a JSON 500, not an HTML page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const brokenUsers = join(mkdtempSync(join(tmpdir(), 'users-')), 'users.json');
    writeFileSync(brokenUsers, '{ not json');
    const broken = createApp({ journeysDir, usersFile: brokenUsers, progressFile, secret: 'test-secret', assistant: { knowledgeFile, llm: { models: ['m'] }, system: '' } }).listen(0);
    try {
      const res = await fetch(`http://localhost:${(broken.address() as AddressInfo).port}/api/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'a', password: 'b' }),
      });
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: 'internal_error' });
    } finally {
      broken.close();
    }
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

  it('looks up the mission on screen from its ids and sends only published missions to the model', async () => {
    const inputs: string[] = [];
    const fakeGemini = (async (_url: string, init: RequestInit) => {
      inputs.push(JSON.parse(String(init.body)).input);
      const text = JSON.stringify({ terms: 'welcome', answer: 'It welcomes you.', used: [0] });
      return new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const aiServer = createApp({
      journeysDir, usersFile, progressFile, eventsFile, secret: 'test-secret',
      assistant: { knowledgeFile, llm: { apiKey: 'k', models: ['m'], fetch: fakeGemini, log: () => {} }, system: 'Answer in {{language}}.' },
    }).listen(0);
    const aiBase = `http://localhost:${(aiServer.address() as AddressInfo).port}`;
    try {
      const { token } = await (await fetch(`${aiBase}/api/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'leader', password: 'pw' }),
      })).json();
      const askAi = (screen: object) => fetch(`${aiBase}/api/assistant`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: 'What is this about?', locale: 'en', screen }),
      }).then((r) => r.json());

      const welcome = withDrafts.missions.find((m: { id: string }) => m.id === 'article-welcome');
      expect(await askAi({ journeyId: 'sample', missionId: 'article-welcome' })).toMatchObject({ mode: 'llm', fromScreen: true });
      expect(inputs.at(-1)).toContain(`On screen now (source 0):\nMission (article): ${welcome.title.en}`);

      // Hidden in the 'drafts' journey, and a journey id that is not a file name: the mission text is never sent.
      const before = inputs.length;
      expect(await askAi({ journeyId: 'drafts', missionId: 'article-welcome' })).not.toHaveProperty('fromScreen');
      expect(await askAi({ journeyId: '../sample', missionId: 'article-welcome' })).not.toHaveProperty('fromScreen');
      expect(inputs.slice(before).some((input) => input.includes('Mission (article)'))).toBe(false);
    } finally {
      await new Promise<void>((resolve) => aiServer.close(() => resolve()));
    }
  });

  it('counts unanswered questions as missing topics for HR, without user ids', async () => {
    const res = await ask('leader', { question: 'Where is the Zebra garage?', locale: 'en' });
    expect(await res.json()).toMatchObject({ mode: 'none' });
    expect(readEvents(eventsFile).at(-1)).toMatchObject({ type: 'assistant_no_answer', payload: { topic: 'zebra garage' } });

    const topics = async (user: string) => {
      const { token } = await (await login(user, 'pw')).json();
      return fetch(`${base}/api/hr/missing-topics`, { headers: { authorization: `Bearer ${token}` } });
    };
    expect(await (await topics('hr')).json()).toEqual([]); // one person only: hidden

    await ask('hr', { question: 'zebra garage??', locale: 'en' });
    const list = await (await topics('hr')).json();
    expect(list).toEqual([{ topic: 'zebra garage', count: 2, lastAsked: expect.any(String) }]);
    expect((await topics('admin')).status).toBe(200);
    expect((await topics('leader')).status).toBe(403);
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
    expect((await draft('admin', { sentenceIndex: 0, type: 'quiz' })).status).toBe(400);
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

  it.each(['admin', 'hr'])('lets %s draft a verified fact without citing an unrelated source', async (role) => {
    const file = join(journeysDir, 'sample.json');
    const before = readFileSync(file, 'utf8');
    const fact = 'Synthetic team leaders meet their mentor in the first week.';
    const res = await draft(role, { fact, type: 'article' });
    expect(res.status).toBe(200);
    const mission = await res.json();
    expect(mission).toMatchObject({ type: 'article', status: 'draft', origin: 'ai', config: { body: { en: fact } } });
    expect(mission.sources).toBeUndefined();
    expect(readFileSync(file, 'utf8')).toBe(before);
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

describe('HR dashboard API', () => {
  const tokenFor = async (user: string) => (await (await login(user, 'pw')).json()).token as string;
  const get = async (path: string, user: string) => fetch(`${base}${path}`, { headers: { authorization: `Bearer ${await tokenFor(user)}` } });
  const remind = async (user: string, body: unknown) =>
    fetch(`${base}/api/hr/reminders`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${await tokenFor(user)}` }, body: JSON.stringify(body) });

  it('gives hr and admin the overview, nobody else', async () => {
    const res = await get('/api/hr/overview?journeyId=sample', 'hr');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.leaders.map((l: { id: string }) => l.id).sort()).toEqual(['user-demo', 'user-leader', 'user-leader-2', 'user-leader-3', 'user-leader-4', 'user-leader-5', 'user-leader-6', 'user-meister', 'user-mentor']);
    expect((await (await get('/api/hr/overview', 'admin')).json()).journeyId).toEqual(expect.any(String)); // default journey
    expect((await get('/api/hr/overview?journeyId=sample', 'leader')).status).toBe(403);
    expect((await get('/api/hr/overview?journeyId=sample', 'manager')).status).toBe(403);
    expect((await get('/api/hr/overview?journeyId=nope', 'hr')).status).toBe(404);
    const unitB = await (await get('/api/hr/overview?journeyId=sample&unit=Unit%20B', 'hr')).json();
    expect(unitB.leaders.map((l: { id: string }) => l.id).sort()).toEqual(['user-demo', 'user-meister']);
  });

  it('shows the leader detail to hr only, and only for leaders', async () => {
    expect((await get('/api/hr/leaders/user-leader?journeyId=sample', 'hr')).status).toBe(200);
    expect((await get('/api/hr/leaders/user-leader?journeyId=sample', 'admin')).status).toBe(403);
    expect((await get('/api/hr/leaders/user-admin?journeyId=sample', 'hr')).status).toBe(404);
  });

  it('logs a mock reminder for a leader', async () => {
    expect((await remind('hr', { userId: 'user-leader' })).status).toBe(201);
    expect(readEvents(eventsFile).at(-1)).toMatchObject({ type: 'reminder_sent', userId: 'user-leader', payload: { by: 'user-hr' } });
    expect((await remind('hr', { userId: 'user-admin' })).status).toBe(404);
    expect((await remind('hr', {})).status).toBe(400);
    expect((await remind('admin', { userId: 'user-leader' })).status).toBe(201);
    expect((await fetch(`${base}/api/hr/overview`)).status).toBe(401);
    expect((await remind('leader', { userId: 'user-leader' })).status).toBe(403);
  });
});
