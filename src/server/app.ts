// Express API. Routes follow docs/KICKOFF.md section 4 (API surface): login, current user,
// journeys (admin can create and replace), progress, events, notes and the assistant.
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { applyLevelTest } from '../engine/levelTest';
import { applyCompletion } from '../engine/rules';
import { emptyProgress, isShown, journeyState, leaderView, levelsWithoutTest, missionStatus } from '../engine/unlock';
import { AppEventSchema, JourneySchema } from '../shared/schemas';
import type { AppEvent, Progress, Role } from '../shared/types';
import { buildManagement } from './management';
import { canConfirm, currentCode, findByCode, qrPayload, verifyQr } from './meeting';
import { answerQuestion, RateLimiter } from './assistant';
import { missionScreenText } from './screen';
import { hrOverview, leaderDetail } from './hrDashboard';
import { signToken, verifyPassword, verifyToken, type TokenPayload } from './auth';
import { buildDraft, DRAFT_TYPES, PROMPT_FILE as BUILDER_PROMPT_FILE } from './drafts';
import { oneSentence, type LlmConfig } from './llm';
import { missingTopics, normalizeTopic } from './missingTopics';
import { buildIndex, loadKnowledge, type KnowledgeIndex } from './retrieval';
import {
  appendEvent, isMeetingVerified, journeyPath, listJourneys, readAllProgress, readEvents, readJourney, readNote, readProgress, readUsers, toPublicUser, writeJourney, writeMeeting, writeUserProfile, writeUserUnlockAll, writeNote, writeProgress,
  type StoredUser,
} from './storage';

export interface AssistantOptions {
  knowledgeFile: string;
  llm: LlmConfig;
  /** System prompt with a {{language}} placeholder, from config/prompts/assistant.md. */
  system: string;
  rateLimit?: { max: number; windowMs: number };
}
export interface AppOptions {
  journeysDir: string; usersFile: string; progressFile: string; secret: string; notesFile?: string; eventsFile?: string; meetingsFile?: string;
  /** Development/showroom mode: ignore progression and audience gates, but never expose hidden or draft missions. */
  unlockAll?: boolean;
  assistant: AssistantOptions;
}

const AskBody = z.object({
  question: z.string().trim().min(1).max(500),
  locale: z.enum(['en', 'cs']),
  context: z.string().trim().max(500).optional(),
  screen: z.object({ journeyId: z.string().max(64), missionId: z.string().max(100) }).optional(),
});

const CompleteBody = z.object({
  journeyId: z.string().min(1),
  missionId: z.string().min(1),
  seconds: z.number().nonnegative(),
  // Known limitation (#120): the browser computes mission scores and the server trusts them; a missing score counts as 1.
  // Production would send the answers and score them here.
  score: z.number().min(0).max(1).optional(),
  rating: z.union([z.literal(1), z.literal(-1)]).optional(),
});

/** Events a signed-in user may report themselves. The server writes login and mission_completed on its own. */
const CLIENT_EVENTS = ['mission_started', 'rating', 'assistant_asked'] as const;
const RatingPayload = z.object({
  rating: z.union([z.literal(1), z.literal(-1)]),
  journeyId: z.string().min(1).optional(),
  comment: z.string().max(500).optional(),
});
const EventBody = z.object({
  type: z.enum(CLIENT_EVENTS),
  missionId: z.string().min(1).optional(),
  levelId: z.string().min(1).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

const VerifyBody = z.object({
  journeyId: z.string().min(1),
  missionId: z.string().min(1),
  scanned: z.string().max(200).optional(),
  code: z.string().max(10).optional(),
}).refine((b) => (b.scanned === undefined) !== (b.code === undefined), 'send either scanned or code');
const ProfileBody = z.object({
  experience: z.enum(['first', 'experienced']),
  environment: z.enum(['office', 'production']),
});
const UnlockAllBody = z.object({ enabled: z.boolean() });

const toSessionUser = (user: StoredUser) => ({
  ...toPublicUser(user),
  ...(user.canUnlockAll ? { canUnlockAll: true, unlockAll: Boolean(user.unlockAll) } : {}),
});

export type AuthedRequest = Request & { auth?: TokenPayload };

/** Middleware: rejects requests without a valid token. Pass roles to also restrict by role. */
export const requireAuth = (secret: string, ...roles: Role[]) =>
  (req: AuthedRequest, res: Response, next: NextFunction) => {
    const token = req.get('authorization')?.replace(/^Bearer /, '') ?? '';
    const payload = verifyToken(token, secret);
    if (!payload) return void res.status(401).json({ error: 'not_authenticated' });
    if (roles.length && !roles.includes(payload.role)) return void res.status(403).json({ error: 'forbidden' });
    req.auth = payload;
    next();
  };

const DraftBody = z.object({
  sourceId: z.string().min(1).optional(),
  type: z.enum(DRAFT_TYPES),
  sentenceIndex: z.number().int().min(0).optional(),
  // A draft is built around one fact, so a typed fact is one sentence, like a picked source sentence.
  fact: z.string().trim().min(10).max(300).refine((f) => oneSentence(f) === f, 'The fact must be one sentence.').optional(),
}).refine((b) => (b.sentenceIndex === undefined) !== (b.fact === undefined), 'Give sentenceIndex or fact, not both.')
  .refine((b) => b.sentenceIndex === undefined || b.sourceId !== undefined, 'A source is required for a sentence.');

const MAX_NOTE_CHARS = 5000;
const ACTION_NOTE_MIN_CHARS = 10;

export function createApp({
  journeysDir, usersFile, progressFile, secret, assistant,
  notesFile = join(dirname(progressFile), 'notes.json'),
  eventsFile = join(dirname(progressFile), 'events.jsonl'),
  meetingsFile = join(dirname(progressFile), 'meetings.json'),
  unlockAll = false,
}: AppOptions) {
  const app = express();
  app.use(express.json({ limit: '1mb' })); // journeys are larger than the 100 kB default

  const auth = (...roles: Role[]) => requireAuth(secret, ...roles);
  const log = (event: Omit<AppEvent, 'at'>) => appendEvent(eventsFile, { ...event, at: new Date().toISOString() });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 10 tries a minute per username: stops password guessing and floods of slow scrypt checks.
  // A correct login clears the count, so only wrong tries pile up.
  const loginLimiter = new RateLimiter(10, 60_000);
  app.post('/api/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (!loginLimiter.allow(String(username))) return void res.status(429).json({ error: 'rate_limited' });
    const user = readUsers(usersFile).find((u) => u.username === username);
    if (!user || typeof password !== 'string' || !verifyPassword(password, user.passwordHash)) {
      return void res.status(401).json({ error: 'invalid_credentials' });
    }
    loginLimiter.reset(String(username));
    log({ type: 'login', userId: user.id });
    res.json({ token: signToken(user, secret), user: toSessionUser(user) });
  });

  app.get('/api/me', auth(), (req: AuthedRequest, res) => {
    const user = readUsers(usersFile).find((u) => u.id === req.auth!.sub);
    if (!user) return void res.status(401).json({ error: 'not_authenticated' });
    res.json(toSessionUser(user));
  });

  app.put('/api/dev/unlock-all', auth('leader'), (req: AuthedRequest, res) => {
    const body = UnlockAllBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body', issues: body.error.issues });
    if (!writeUserUnlockAll(usersFile, req.auth!.sub, body.data.enabled)) {
      return void res.status(403).json({ error: 'forbidden' });
    }
    res.json({ unlockAll: body.data.enabled });
  });

  app.get('/api/journeys', auth(), (_req, res) => {
    res.json(listJourneys(journeysDir).map(({ id, title, audience }) => ({ id, title, audience })));
  });

  app.get('/api/journeys/:id', auth(), (req: AuthedRequest, res) => {
    const journey = readJourney(journeysDir, String(req.params.id));
    if (!journey) return void res.status(404).json({ error: 'not_found' });
    // Only content editors see drafts and hidden missions (and the answers of draft quizzes).
    res.json(['admin', 'hr'].includes(req.auth!.role) ? journey : leaderView(journey));
  });

  // Validates a journey body. Sends 400 with a readable message and returns null when it is invalid.
  const parseJourney = (body: unknown, res: Response) => {
    const result = JourneySchema.safeParse(body);
    if (!result.success) {
      res.status(400).json({ error: 'invalid_journey', message: z.prettifyError(result.error), issues: result.error.issues });
      return null;
    }
    const stuck = levelsWithoutTest(result.data);
    if (stuck.length) {
      res.status(400).json({
        error: 'level_without_test',
        message: `The final test of level ${stuck.join(', ')} has no published mission for some profile (experience x environment), so those leaders could never pass it.`,
      });
      return null;
    }
    return result.data;
  };

  app.post('/api/journeys', auth('admin'), (req, res) => {
    const journey = parseJourney(req.body, res);
    if (!journey) return;
    const file = journeyPath(journeysDir, journey.id);
    if (!file) return void res.status(400).json({ error: 'invalid_id', message: 'Use 1-64 lowercase letters, digits and dashes, starting with a letter or digit.' });
    // Files whose id differs from their name are ignored (see storage), so the file name is enough.
    if (existsSync(file)) {
      return void res.status(409).json({ error: 'journey_exists' });
    }
    writeJourney(journeysDir, journey);
    res.status(201).json(journey);
  });

  app.put('/api/journeys/:id', auth('admin'), (req, res) => {
    const id = String(req.params.id);
    const file = journeyPath(journeysDir, id);
    if (!file || !existsSync(file)) return void res.status(404).json({ error: 'not_found' });
    const journey = parseJourney(req.body, res);
    if (!journey) return;
    if (journey.id !== id) return void res.status(400).json({ error: 'id_mismatch', message: `Body id must be "${id}".` });
    writeJourney(journeysDir, journey);
    res.json(journey);
  });

  // The profile always comes from the user record (set by HR), so a change applies to every journey at once.
  // Users without one (e.g. the synthetic cohort) keep the profile stored with their progress.
  const progressOf = (userId: string, journeyId: string): Progress => {
    const stored = readProgress(progressFile, userId, journeyId) ?? emptyProgress(userId, journeyId);
    const profile = readUsers(usersFile).find((u) => u.id === userId)?.profile;
    return profile ? { ...stored, profile } : stored;
  };

  // Effective unlock-all flag: either enabled globally (APP_UNLOCK_ALL=true) or toggled on by the dev account.
  const isUnlockedFor = (userId: string) =>
    unlockAll || Boolean(readUsers(usersFile).find((u) => u.id === userId && u.canUnlockAll && u.unlockAll));

  // Progress of the signed-in user, plus the computed unlock state so the client does not repeat the rules.
  app.get('/api/progress/:journeyId', auth('leader'), (req: AuthedRequest, res) => {
    const journey = readJourney(journeysDir, String(req.params.journeyId));
    if (!journey) return void res.status(404).json({ error: 'not_found' });
    const progress = progressOf(req.auth!.sub, journey.id);
    const unlocked = isUnlockedFor(req.auth!.sub);
    res.json({ progress, state: journeyState(journey, progress, { unlockAll: unlocked }) });
  });

  app.post('/api/progress/complete', auth('leader'), (req: AuthedRequest, res) => {
    const body = CompleteBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body', issues: body.error.issues });
    const { journeyId, missionId, ...result } = body.data;
    const journey = readJourney(journeysDir, journeyId);
    if (!journey) return void res.status(404).json({ error: 'not_found' });
    const before = progressOf(req.auth!.sub, journey.id);
    const unlocked = isUnlockedFor(req.auth!.sub);
    const status = missionStatus(journey, before, missionId, { unlockAll: unlocked });
    if (status === 'unknown' || status === 'hidden') return void res.status(404).json({ error: 'not_found' });
    if (status === 'locked') return void res.status(409).json({ error: 'mission_locked' });
    const mission = journey.missions.find((m) => m.id === missionId)!;
    // A real meeting counts only after the other person was confirmed by QR code or code.
    if (mission.type === 'meeting' && !isMeetingVerified(meetingsFile, req.auth!.sub, journey.id, missionId)) {
      return void res.status(403).json({ error: 'meeting_not_verified' });
    }
    const completed = applyCompletion(before, journey, mission, result);
    const { progress, result: levelResult } = applyLevelTest(completed, journey, missionId, { unlockAll: unlocked });
    writeProgress(progressFile, progress);
    const userId = req.auth!.sub;
    log({ type: 'mission_completed', userId, missionId, payload: { seconds: result.seconds, ...(result.score === undefined ? {} : { score: result.score }) } });
    if (result.rating !== undefined) log({ type: 'rating', userId, missionId, payload: { rating: result.rating } });
    if (levelResult) {
      log({ type: levelResult.passed ? 'level_passed' : 'level_failed', userId, levelId: levelResult.levelId, payload: { score: levelResult.score, attempts: levelResult.attempts } });
    }
    res.json({ progress, state: journeyState(journey, progress, { unlockAll: unlocked }), levelResult });
  });

  // Own QR payload and 6-digit code, shown on the profile so the other person can confirm a meeting.
  app.get('/api/meeting/token', auth(), (req: AuthedRequest, res) => {
    res.json({ qr: qrPayload(req.auth!.sub, secret), ...currentCode(req.auth!.sub, secret) });
  });

  // The leader scanned the other person's QR code or typed their code. Checks who it is and that they may confirm.
  // 10 tries a minute per leader, so nobody can guess a 6-digit code.
  const meetingLimiter = new RateLimiter(10, 60_000);
  app.post('/api/meeting/verify', auth('leader'), (req: AuthedRequest, res) => {
    if (!meetingLimiter.allow(req.auth!.sub)) return void res.status(429).json({ error: 'rate_limited' });
    const body = VerifyBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body' });
    const { journeyId, missionId, scanned, code } = body.data;
    const mission = readJourney(journeysDir, journeyId)?.missions.find((m) => m.id === missionId);
    if (mission?.type !== 'meeting') return void res.status(404).json({ error: 'not_found' });
    const me = { id: req.auth!.sub };
    const users = readUsers(usersFile);
    const other = scanned !== undefined
      ? users.find((u) => u.id === verifyQr(scanned, secret))
      : findByCode(code!, users.filter((u) => canConfirm(mission.config.withRole, me, u)), secret);
    if (!other) return void res.status(400).json({ error: 'invalid_code' });
    if (!canConfirm(mission.config.withRole, me, other)) return void res.status(403).json({ error: 'wrong_person' });
    writeMeeting(meetingsFile, me.id, journeyId, missionId, other.id);
    log({ type: 'meeting_verified', userId: me.id, missionId, payload: { withRole: mission.config.withRole, withUserId: other.id } });
    res.json({ ok: true, with: other.displayName });
  });

  // Aggregates for managers: per unit, no names, small units merged or hidden (see management.ts).
  app.get('/api/dashboard/management', auth('manager'), (req, res) => {
    const journeys = listJourneys(journeysDir).sort((a, b) => b.levels.length - a.levels.length);
    const journey = (typeof req.query.journeyId === 'string' ? journeys.find((j) => j.id === req.query.journeyId) : journeys[0]);
    if (!journey) return void res.status(404).json({ error: 'not_found' });
    const events = readEvents(eventsFile);
    const now = Math.max(Date.now(), ...events.map((e) => Date.parse(e.at)));
    res.json(buildManagement(journey, readUsers(usersFile), readAllProgress(progressFile), events, now));
  });

  // Analytics events from the web app. The user id and time always come from the server.
  app.post('/api/events', auth('leader'), (req: AuthedRequest, res) => {
    const body = EventBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body', issues: body.error.issues });
    const event = { ...body.data, userId: req.auth!.sub, at: new Date().toISOString() };
    const checked = AppEventSchema.safeParse(event);
    if (!checked.success) return void res.status(400).json({ error: 'invalid_event' });
    if (event.type === 'rating') {
      const payload = RatingPayload.safeParse(event.payload);
      if (!payload.success) return void res.status(400).json({ error: 'invalid_event' });
      const { journeyId } = payload.data;
      if (journeyId !== undefined) {
        const { missionId, userId } = event;
        const journey = readJourney(journeysDir, journeyId);
        if (!missionId || !journey?.missions.some((mission) => mission.id === missionId)) {
          return void res.status(404).json({ error: 'not_found' });
        }
        const alreadyRated = readEvents(eventsFile).some((entry) => entry.type === 'rating'
          && entry.userId === userId && entry.missionId === missionId && entry.payload?.journeyId === journeyId);
        if (alreadyRated) return void res.json({ ok: true });
        if (!Object.hasOwn(progressOf(userId, journeyId).completed, missionId)) {
          return void res.status(409).json({ error: 'mission_not_completed' });
        }
      }
    }
    appendEvent(eventsFile, checked.data);
    res.status(201).json({ ok: true });
  });

  // HR dashboard (#35). Users go through toPublicUser, so password hashes never reach the aggregation.
  const leaderById = (id: string) => readUsers(usersFile).find((u) => u.id === id && u.role === 'leader');

  // Without journeyId: the journey with the most levels, the one `make setup` seeds the cohort on.
  app.get('/api/hr/overview', auth('hr', 'admin'), (req, res) => {
    const journey = req.query.journeyId
      ? readJourney(journeysDir, String(req.query.journeyId))
      : listJourneys(journeysDir).sort((a, b) => b.levels.length - a.levels.length)[0];
    if (!journey) return void res.status(404).json({ error: 'not_found' });
    const unit = typeof req.query.unit === 'string' && req.query.unit ? req.query.unit : undefined;
    res.json(hrOverview({
      journey, unit, now: new Date(),
      users: readUsers(usersFile).map((u) => ({
        ...toPublicUser(u),
        ...(u.profile ? { profile: u.profile } : {}),
        ...(u.canUnlockAll ? { canUnlockAll: true } : {}),
      })),
      progress: readAllProgress(progressFile), events: readEvents(eventsFile),
    }));
  });

  // Individual view only for HR (GDPR answer from the mentors is still open): level results and times, no notes.
  app.get('/api/hr/leaders/:id', auth('hr'), (req, res) => {
    const journey = readJourney(journeysDir, String(req.query.journeyId ?? ''));
    const user = leaderById(String(req.params.id));
    if (!journey || !user) return void res.status(404).json({ error: 'not_found' });
    res.json(leaderDetail(journey, toPublicUser(user), readProgress(progressFile, user.id, journey.id), user.profile));
  });

  // HR sets a leader's experience and work environment (#19): the path is filtered by it. Leaders cannot change it.
  app.put('/api/hr/leaders/:id/profile', auth('hr', 'admin'), (req, res) => {
    const body = ProfileBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body', issues: body.error.issues });
    if (!writeUserProfile(usersFile, String(req.params.id), body.data)) return void res.status(404).json({ error: 'not_found' });
    res.json({ profile: body.data });
  });

  // Mock reminder: nothing is sent, the event shows up in the log.
  app.post('/api/hr/reminders', auth('hr', 'admin'), (req: AuthedRequest, res) => {
    if (typeof req.body?.userId !== 'string') return void res.status(400).json({ error: 'invalid_body' });
    const user = leaderById(req.body.userId);
    if (!user) return void res.status(404).json({ error: 'not_found' });
    log({ type: 'reminder_sent', userId: user.id, payload: { by: req.auth!.sub } });
    res.status(201).json({ ok: true });
  });

  // Private notes for reflect missions and action proofs. Each user can only read and write their own.
  const noteMission = (journeyId: string, missionId: string) => {
    const mission = readJourney(journeysDir, journeyId)?.missions.find((m) => m.id === missionId);
    return mission?.type === 'reflect' || mission?.type === 'action' ? mission : null;
  };

  app.get('/api/notes/:journeyId/:missionId', auth('leader'), (req: AuthedRequest, res) => {
    const { journeyId, missionId } = req.params as Record<string, string>;
    res.json({ text: readNote(notesFile, req.auth!.sub, journeyId, missionId) ?? '' });
  });

  app.put('/api/notes/:journeyId/:missionId', auth('leader'), (req: AuthedRequest, res) => {
    const { journeyId, missionId } = req.params as Record<string, string>;
    const mission = noteMission(journeyId, missionId);
    if (!mission) return void res.status(404).json({ error: 'not_found' });
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const minChars = mission.type === 'reflect' ? mission.config.minChars : ACTION_NOTE_MIN_CHARS;
    if (text.length < minChars || text.length > MAX_NOTE_CHARS) return void res.status(400).json({ error: 'invalid_text' });
    writeNote(notesFile, req.auth!.sub, journeyId, missionId, text);
    res.json({ ok: true });
  });

  // The knowledge index is rebuilt when make ingest has written a newer file, so no restart is needed.
  let cached: { mtime: number; index: KnowledgeIndex } | null = null;
  const knowledgeIndex = () => {
    const mtime = existsSync(assistant.knowledgeFile) ? statSync(assistant.knowledgeFile).mtimeMs : 0;
    if (!cached || cached.mtime !== mtime) cached = { mtime, index: buildIndex(loadKnowledge(assistant.knowledgeFile)) };
    return cached.index;
  };
  const limit = assistant.rateLimit ?? { max: 10, windowMs: 60_000 };
  const limiter = new RateLimiter(limit.max, limit.windowMs);

  // Source labels for missions and AI answers (#43). Labels only: the organizer text stays on the server.
  app.get('/api/sources', auth(), (_req, res) => {
    try {
      res.json(Object.fromEntries(knowledgeIndex().chunks.map((c) => [c.id, c.label])));
    } catch {
      // A broken knowledge.json: missions show the bare ids. A missing one gives an empty index.
      console.warn(`Cannot read ${assistant.knowledgeFile}. Run: make ingest`);
      res.json({});
    }
  });

  // The question itself is never logged: it can contain personal details. Only when there is no answer,
  // its normalized topic (no stop words, max 60 characters) is logged, so HR can see what the material misses (#79).
  app.post('/api/assistant', auth(), async (req: AuthedRequest, res) => {
    const body = AskBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body', issues: body.error.issues });
    if (!limiter.allow(req.auth!.sub)) return void res.status(429).json({ error: 'rate_limited' });
    // The mission on screen, looked up here from its ids: published missions only, our own text only.
    const { screen, locale } = body.data;
    const onScreen = screen && readJourney(journeysDir, screen.journeyId)?.missions.find((m) => m.id === screen.missionId && isShown(m));
    const screenText = onScreen ? missionScreenText(onScreen, locale) : undefined;
    const answer = await answerQuestion(body.data, { index: knowledgeIndex(), llm: assistant.llm, system: assistant.system, screenText });
    const topic = answer.mode === 'none' ? normalizeTopic(body.data.question) : '';
    if (topic) log({ type: 'assistant_no_answer', userId: req.auth!.sub, payload: { topic } });
    res.json(answer);
  });

  // Topics the assistant could not answer, asked by at least 2 different people. No user ids.
  app.get('/api/hr/missing-topics', auth('hr', 'admin'), (_req, res) => {
    res.json(missingTopics(readEvents(eventsFile)));
  });

  // AI mission builder (#41). Source sentences stay on this server; Gemini gets one sentence per request.
  const builderPrompt = readFileSync(BUILDER_PROMPT_FILE, 'utf8');
  const draftLimiter = new RateLimiter(limit.max, limit.windowMs);

  app.get('/api/admin/sources', auth('admin', 'hr'), (_req, res) => {
    res.json(knowledgeIndex().chunks.map(({ id, label, sentences }) => ({ id, label, sentences })));
  });

  app.post('/api/admin/drafts', auth('admin', 'hr'), async (req: AuthedRequest, res) => {
    const body = DraftBody.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: 'invalid_body', message: z.prettifyError(body.error) });
    const { sourceId, sentenceIndex } = body.data;
    const chunk = sourceId === undefined ? undefined : knowledgeIndex().chunks.find((c) => c.id === sourceId);
    if (sourceId !== undefined && (!chunk || (sentenceIndex ?? -1) >= chunk.sentences.length)) {
      return void res.status(404).json({ error: 'not_found' });
    }
    if (!draftLimiter.allow(req.auth!.sub)) return void res.status(429).json({ error: 'rate_limited' });
    res.json(await buildDraft({ chunk, ...body.data }, assistant.llm, builderPrompt));
  });

  // Body parser errors (bad JSON, body too large) as JSON instead of Express's HTML page with a stack trace.
  app.use((error: { status?: number } | null | undefined, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent || !error?.status || error.status >= 500) return next(error);
    res.status(error.status).json({ error: 'bad_request' });
  });

  // Anything else: log it and answer with JSON, never Express's HTML page with a stack trace.
  app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    // A JSON parse error message quotes the file it read (for example users.json with password hashes): log its name only.
    const detail = !(error instanceof Error) ? 'unknown' : error instanceof SyntaxError ? error.name : error.stack;
    console.error(`Internal error on ${req.method} ${req.path}: ${detail}`);
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}
