import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AppEventSchema, JourneySchema, MissionSchema, UserSchema } from './schemas';

const sample = JSON.parse(readFileSync('config/journeys/sample.json', 'utf8'));
const clone = () => structuredClone(sample);
const mission = (id: string) => structuredClone(sample.missions.find((m: { id: string }) => m.id === id));

describe('sample journey', () => {
  it('passes the journey schema', () => {
    const result = JourneySchema.safeParse(sample);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it('has at least one mission of every type', () => {
    const types = new Set(sample.missions.map((m: { type: string }) => m.type));
    for (const t of ['article', 'video', 'podcast', 'quiz', 'scenario', 'reflect', 'action',
      'discovery', 'assistant', 'minigame', 'meeting']) {
      expect(types, t).toContain(t);
    }
  });
});

describe('estMinutes limit', () => {
  it('rejects a quiz longer than 5 minutes', () => {
    const quiz = { ...mission('quiz-team-basics'), estMinutes: 6 };
    expect(MissionSchema.safeParse(quiz).success).toBe(false);
  });

  it.each(['meeting-hrbp', 'action-team-manual'])('allows %s to take longer than 5 minutes', (id) => {
    expect(MissionSchema.safeParse({ ...mission(id), estMinutes: 45 }).success).toBe(true);
  });
});

describe('mission checks', () => {
  it('rejects a quiz answer index that does not exist', () => {
    const quiz = mission('quiz-team-basics');
    quiz.config.questions[0].correct = 9;
    expect(MissionSchema.safeParse(quiz).success).toBe(false);
  });

  it('rejects a match minigame item with an unknown target', () => {
    const game = mission('minigame-who-to-call');
    game.config.items[0].target = 'nobody';
    expect(MissionSchema.safeParse(game).success).toBe(false);
  });

  it('rejects a meeting with an unknown role', () => {
    const meeting = mission('meeting-hrbp');
    meeting.config.withRole = 'ceo';
    expect(MissionSchema.safeParse(meeting).success).toBe(false);
  });

  it('rejects missing Czech text', () => {
    const article = mission('article-welcome');
    article.title.cs = '';
    expect(MissionSchema.safeParse(article).success).toBe(false);
  });
});

describe('journey references', () => {
  it('rejects a level that points to an unknown mission', () => {
    const j = clone();
    j.levels[0].missionIds.push('does-not-exist');
    expect(JourneySchema.safeParse(j).success).toBe(false);
  });

  it('rejects duplicate mission ids', () => {
    const j = clone();
    j.missions.push(structuredClone(j.missions[0]));
    expect(JourneySchema.safeParse(j).success).toBe(false);
  });
});

describe('users and events', () => {
  it('accepts the four roles and nothing else', () => {
    for (const role of ['leader', 'hr', 'manager', 'admin']) {
      expect(UserSchema.safeParse({ id: 'u1', role, displayName: 'Test User' }).success).toBe(true);
    }
    expect(UserSchema.safeParse({ id: 'u1', role: 'guest', displayName: 'Test User' }).success).toBe(false);
  });

  it('accepts a meeting_verified event', () => {
    const event = { type: 'meeting_verified', userId: 'u1', missionId: 'meeting-hrbp', at: new Date().toISOString() };
    expect(AppEventSchema.safeParse(event).success).toBe(true);
  });
});

describe('dependency cycles', () => {
  it('rejects missions that require each other', () => {
    const j = clone();
    const [a, b] = j.missions;
    a.requires = [b.id];
    b.requires = [a.id];
    expect(JourneySchema.safeParse(j).success).toBe(false);
  });

  it('rejects a mission that requires itself', () => {
    const j = clone();
    j.missions[0].requires = [j.missions[0].id];
    expect(JourneySchema.safeParse(j).success).toBe(false);
  });

  it('rejects levels that require each other', () => {
    const j = clone();
    const level = structuredClone(j.levels[0]);
    level.id = 'other-level';
    level.requiresLevels = [j.levels[0].id];
    j.levels[0].requiresLevels = ['other-level'];
    j.levels.push(level);
    expect(JourneySchema.safeParse(j).success).toBe(false);
  });
});

describe('sources, draft status and AI origin (#40)', () => {
  it('accepts sources, status and origin on a mission', () => {
    const m = { ...mission('article-welcome'), sources: ['vacation/slide-3'], status: 'draft', origin: 'ai' };
    expect(MissionSchema.safeParse(m).success).toBe(true);
  });

  it('rejects an unknown status or origin', () => {
    expect(MissionSchema.safeParse({ ...mission('article-welcome'), status: 'live' }).success).toBe(false);
    expect(MissionSchema.safeParse({ ...mission('article-welcome'), origin: 'human' }).success).toBe(false);
  });

  it('rejects an empty source id', () => {
    expect(MissionSchema.safeParse({ ...mission('article-welcome'), sources: [''] }).success).toBe(false);
  });

  it('accepts an assistant_asked event', () => {
    const event = { type: 'assistant_asked', userId: 'u1', at: new Date().toISOString(),
      payload: { missionId: 'quiz-team-basics', questionIndex: 0 } };
    expect(AppEventSchema.safeParse(event).success).toBe(true);
  });

  it.each([
    ['free text', { missionId: 'quiz-team-basics', questionIndex: 0, question: 'my own words' }],
    ['no question index', { missionId: 'quiz-team-basics' }],
    ['no payload', undefined],
  ])('rejects an assistant_asked event with %s', (_, payload) => {
    const event = { type: 'assistant_asked', userId: 'u1', at: new Date().toISOString(), payload };
    expect(AppEventSchema.safeParse(event).success).toBe(false);
  });

  it('accepts an assistant_no_answer event with a short topic only', () => {
    const event = (payload: unknown) => ({ type: 'assistant_no_answer', userId: 'u1', at: new Date().toISOString(), payload });
    expect(AppEventSchema.safeParse(event({ topic: 'shift handover' })).success).toBe(true);
    expect(AppEventSchema.safeParse(event({ topic: 'x'.repeat(61) })).success).toBe(false);
    expect(AppEventSchema.safeParse(event({ topic: '' })).success).toBe(false);
    expect(AppEventSchema.safeParse(event({ topic: 'shift handover', question: 'my own words' })).success).toBe(false);
    expect(AppEventSchema.safeParse(event(undefined)).success).toBe(false);
  });
});
