// zod schemas for the contract in types.ts. Used to validate journeys on load and on admin save.
// Change only in a PR labelled `contract` with lead approval.
import { z } from 'zod';
import type { AppEvent, Journey, Mission, Progress, User } from './types';

export const MAX_MISSION_MINUTES = 5;
/** Mission types whose real activity happens outside the app, so the 5-minute limit does not apply. */
export const UNTIMED_MISSION_TYPES = ['meeting', 'action'] as const;

const text = z.string().trim().min(1);
export const L10nSchema = z.object({ en: text, cs: text });

export const TopicSchema = z.enum([
  'leadership', 'strategy', 'transition', 'finance', 'culture',
  'team', 'hr', 'digital', 'communication', 'legal-safety',
]);

export const AudienceSchema = z.object({
  experience: z.array(z.enum(['first', 'experienced'])).optional(),
  environment: z.array(z.enum(['office', 'production'])).optional(),
});

const missionBase = z.object({
  id: text,
  topic: TopicSchema,
  title: L10nSchema,
  summary: L10nSchema,
  xp: z.number().int().nonnegative(),
  estMinutes: z.number().positive(),
  audience: AudienceSchema.optional(),
  requires: z.array(text).optional(),
  hidden: z.boolean().optional(),
  sources: z.array(text).optional(),
  status: z.enum(['draft', 'published']).optional(),
  origin: z.enum(['team', 'ai']).optional(),
});

const variant = <T extends string, C extends z.ZodType>(type: T, config: C) =>
  missionBase.extend({ type: z.literal(type), config });

export const MissionSchema = z
  .discriminatedUnion('type', [
    variant('article', z.object({ body: L10nSchema })),
    variant('video', z.object({ src: text, transcript: L10nSchema.optional() })),
    variant('podcast', z.object({ src: text, transcript: L10nSchema.optional() })),
    variant('quiz', z.object({
      questions: z.array(z.object({
        q: L10nSchema,
        options: z.array(L10nSchema).min(2),
        correct: z.number().int().nonnegative(),
        explain: L10nSchema,
      })).min(1),
    })),
    variant('scenario', z.object({ packId: text, role: text, chapterId: text })),
    variant('reflect', z.object({ prompt: L10nSchema, minChars: z.number().int().nonnegative() })),
    variant('action', z.object({ instruction: L10nSchema, proof: z.enum(['checkbox', 'note']) })),
    variant('discovery', z.object({
      question: L10nSchema, hint: L10nSchema, accepted: z.array(text).min(1), link: text.optional(),
    })),
    variant('assistant', z.object({ task: L10nSchema, starterPrompts: z.array(L10nSchema) })),
    variant('minigame', z.object({
      variant: z.enum(['match', 'sort']),
      prompt: L10nSchema,
      passScore: z.number().min(0).max(1),
      items: z.array(z.object({ id: text, label: L10nSchema, target: text.optional() })).min(2),
      targets: z.array(z.object({ id: text, label: L10nSchema })).optional(),
    })),
    variant('meeting', z.object({
      withRole: z.enum(['hrbp', 'mentor', 'manager', 'peer']),
      instruction: L10nSchema,
      talkingPoints: z.array(L10nSchema),
      verify: z.enum(['qr', 'code']),
    })),
  ])
  .superRefine((m, ctx) => {
    const untimed = (UNTIMED_MISSION_TYPES as readonly string[]).includes(m.type);
    if (!untimed && m.estMinutes > MAX_MISSION_MINUTES) {
      ctx.addIssue({ code: 'custom', path: ['estMinutes'], message: `'${m.type}' missions must take at most ${MAX_MISSION_MINUTES} minutes` });
    }
    if (m.type === 'quiz') {
      m.config.questions.forEach((q, i) => {
        if (q.correct >= q.options.length) {
          ctx.addIssue({ code: 'custom', path: ['config', 'questions', i, 'correct'], message: 'correct must point to an existing option' });
        }
      });
    }
    if (m.type === 'minigame' && m.config.variant === 'match') {
      const targets = new Set((m.config.targets ?? []).map((t) => t.id));
      m.config.items.forEach((item, i) => {
        if (!item.target || !targets.has(item.target)) {
          ctx.addIssue({ code: 'custom', path: ['config', 'items', i, 'target'], message: 'match items need a target that exists in targets' });
        }
      });
    }
  });

export const LevelSchema = z.object({
  id: text,
  title: L10nSchema,
  missionIds: z.array(text).min(1),
  finalTest: z.object({
    missionIds: z.array(text).min(1),
    passScore: z.number().min(0).max(1),
    onFail: z.enum(['retry', 'review']),
  }),
  requiresLevels: z.array(text).optional(),
});

export const JourneySchema = z
  .object({
    id: text,
    title: L10nSchema,
    audience: AudienceSchema.optional(),
    levels: z.array(LevelSchema).min(1),
    missions: z.array(MissionSchema).min(1),
  })
  .superRefine((j, ctx) => {
    const missionIds = new Set<string>();
    j.missions.forEach((m, i) => {
      if (missionIds.has(m.id)) ctx.addIssue({ code: 'custom', path: ['missions', i, 'id'], message: `duplicate mission id '${m.id}'` });
      missionIds.add(m.id);
    });
    const levelIds = new Set(j.levels.map((l) => l.id));
    if (levelIds.size !== j.levels.length) ctx.addIssue({ code: 'custom', path: ['levels'], message: 'level ids must be unique' });

    const checkRef = (id: string, path: (string | number)[]) => {
      if (!missionIds.has(id)) ctx.addIssue({ code: 'custom', path, message: `unknown mission id '${id}'` });
    };
    j.levels.forEach((l, li) => {
      l.missionIds.forEach((id, k) => checkRef(id, ['levels', li, 'missionIds', k]));
      l.finalTest.missionIds.forEach((id, k) => checkRef(id, ['levels', li, 'finalTest', 'missionIds', k]));
      l.requiresLevels?.forEach((id, k) => {
        if (!levelIds.has(id)) ctx.addIssue({ code: 'custom', path: ['levels', li, 'requiresLevels', k], message: `unknown level id '${id}'` });
      });
    });
    j.missions.forEach((m, mi) => m.requires?.forEach((id, k) => checkRef(id, ['missions', mi, 'requires', k])));

    // A cycle would keep every mission or level in it locked forever.
    const cyclic = (edges: Map<string, string[]>) => {
      const state = new Map<string, 'open' | 'done'>();
      const visit = (id: string): string | null => {
        if (state.get(id) === 'open') return id;
        if (state.get(id) === 'done') return null;
        state.set(id, 'open');
        for (const next of edges.get(id) ?? []) {
          const hit = visit(next);
          if (hit) return hit;
        }
        state.set(id, 'done');
        return null;
      };
      for (const id of edges.keys()) {
        const hit = visit(id);
        if (hit) return hit;
      }
      return null;
    };
    const missionCycle = cyclic(new Map(j.missions.map((m) => [m.id, m.requires ?? []])));
    if (missionCycle) ctx.addIssue({ code: 'custom', path: ['missions'], message: `mission '${missionCycle}' is part of a requires cycle` });
    const levelCycle = cyclic(new Map(j.levels.map((l) => [l.id, l.requiresLevels ?? []])));
    if (levelCycle) ctx.addIssue({ code: 'custom', path: ['levels'], message: `level '${levelCycle}' is part of a requiresLevels cycle` });
  });

export const RoleSchema = z.enum(['leader', 'hr', 'manager', 'admin']);
export const UserSchema = z.object({ id: text, role: RoleSchema, displayName: text, unit: text.optional() });

export const AppEventSchema = z.object({
  type: z.enum(['login', 'mission_started', 'mission_completed', 'level_passed', 'level_failed',
    'meeting_verified', 'rating', 'reminder_sent', 'assistant_asked', 'assistant_no_answer']),
  userId: text,
  missionId: text.optional(),
  levelId: text.optional(),
  at: z.iso.datetime(),
  payload: z.record(z.string(), z.unknown()).optional(),
}).superRefine((e, ctx) => {
  // The quiz help event (#42) may only name the question, never carry the leader's own text.
  const assistantPayload = z.strictObject({ missionId: text, questionIndex: z.number().int().nonnegative() });
  if (e.type === 'assistant_asked' && !assistantPayload.safeParse(e.payload).success) {
    ctx.addIssue({ code: 'custom', path: ['payload'], message: 'assistant_asked needs exactly { missionId, questionIndex }' });
  }
  // A missing topic (#79) is the normalized question only, short enough to hold no personal story.
  const noAnswerPayload = z.strictObject({ topic: z.string().min(1).max(60) });
  if (e.type === 'assistant_no_answer' && !noAnswerPayload.safeParse(e.payload).success) {
    ctx.addIssue({ code: 'custom', path: ['payload'], message: 'assistant_no_answer needs exactly { topic } (1 to 60 characters)' });
  }
});

export const CompletionSchema = z.object({
  at: z.iso.datetime(),
  seconds: z.number().nonnegative(),
  score: z.number().min(0).max(1).optional(),
  rating: z.union([z.literal(1), z.literal(-1)]).optional(),
});

export const ProgressSchema = z.object({
  userId: text,
  journeyId: text,
  profile: z.object({
    experience: z.enum(['first', 'experienced']),
    environment: z.enum(['office', 'production']),
  }),
  completed: z.record(z.string(), CompletionSchema),
  xp: z.number().int().nonnegative(),
  badges: z.array(z.string()),
  streakDays: z.number().int().nonnegative(),
  dailyGoalMinutes: z.number().int().positive(),
  todayMinutes: z.number().nonnegative(),
  levelResults: z.record(z.string(), z.object({
    score: z.number().min(0).max(1),
    passed: z.boolean(),
    attempts: z.number().int().nonnegative(),
  })),
  bestXp: z.record(z.string(), z.number().int().nonnegative()).optional(),
});

// Compile-time check that the schemas and the hand-written types stay in step.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const inSync = <T extends true>(): T | undefined => undefined;
inSync<Same<z.infer<typeof MissionSchema>, Mission>>();
inSync<Same<z.infer<typeof JourneySchema>, Journey>>();
inSync<Same<z.infer<typeof UserSchema>, User>>();
inSync<Same<z.infer<typeof AppEventSchema>, AppEvent>>();
inSync<Same<z.infer<typeof ProgressSchema>, Progress>>();
