import { describe, expect, it } from 'vitest';
import { JourneySchema } from '../shared/schemas';
import type { Journey, Mission, Progress } from '../shared/types';
import { applyLevelTest, reviewLessons } from './levelTest';
import { applyCompletion } from './rules';
import { emptyProgress, journeyState } from './unlock';

const l = (en: string) => ({ en, cs: en });
const article = (id: string, topic: Mission['topic']): Mission => ({
  id, type: 'article', topic, title: l(id), summary: l(id), xp: 10, estMinutes: 2, config: { body: l('text') },
} as Mission);

const make = (onFail: 'retry' | 'review'): Journey => JourneySchema.parse({
  id: 'j', title: l('J'),
  levels: [
    { id: 'l1', title: l('L1'), missionIds: ['a', 'b', 'c'], finalTest: { missionIds: ['t1', 't2'], passScore: 0.7, onFail } },
    { id: 'l2', title: l('L2'), missionIds: ['d'], finalTest: { missionIds: ['t3'], passScore: 0.7, onFail: 'retry' } },
  ],
  missions: [article('a', 'hr'), article('b', 'team'), article('c', 'hr'), article('t1', 'hr'), article('t2', 'hr'), article('d', 'team'), article('t3', 'team')],
});

const done = (ids: string[], scores: Record<string, number> = {}): Progress => ({
  ...emptyProgress('u', 'j'),
  completed: Object.fromEntries(ids.map((id) => [id, { at: '2026-12-03T10:00:00Z', seconds: 60, ...(id in scores ? { score: scores[id] } : {}) }])),
});

describe('applyLevelTest', () => {
  it('does nothing until every test mission is done', () => {
    const { result } = applyLevelTest(done(['a', 'b', 'c', 't1']), make('retry'), 't1');
    expect(result).toBeNull();
  });

  it('does nothing for a lesson', () => {
    expect(applyLevelTest(done(['a']), make('retry'), 'a').result).toBeNull();
  });

  it('passes at the pass score, stores the result and opens the next level', () => {
    const journey = make('retry');
    const { progress, result } = applyLevelTest(done(['a', 'b', 'c', 't1', 't2'], { t1: 0.6, t2: 0.8 }), journey, 't2');
    expect(result).toEqual({ levelId: 'l1', score: 0.7, passed: true, attempts: 1 });
    expect(progress.levelResults.l1).toEqual({ score: 0.7, passed: true, attempts: 1 });
    expect(progress.badges).toContain('first-level');
    expect(journeyState(journey, progress).levels[1].status).toBe('open');
  });

  it('fails below the pass score and clears only the test on retry', () => {
    const { progress, result } = applyLevelTest(done(['a', 'b', 'c', 't1', 't2'], { t1: 0.4, t2: 0.6 }), make('retry'), 't2');
    expect(result).toMatchObject({ passed: false, score: 0.5, attempts: 1 });
    expect(Object.keys(progress.completed).sort()).toEqual(['a', 'b', 'c']);
    expect(progress.levelResults.l1.passed).toBe(false);
  });

  it('counts attempts and can pass on the second try', () => {
    const journey = make('retry');
    const first = applyLevelTest(done(['a', 'b', 'c', 't1', 't2'], { t1: 0.2, t2: 0.2 }), journey, 't2').progress;
    const again = { ...first, completed: { ...first.completed, t1: { at: 'x', seconds: 1, score: 1 }, t2: { at: 'x', seconds: 1, score: 1 } } };
    const second = applyLevelTest(again, journey, 't2');
    expect(second.result).toMatchObject({ passed: true, attempts: 2 });
  });

  it('with review, also clears the lessons on the topic of the test', () => {
    const journey = make('review');
    expect(reviewLessons(journey, journey.levels[0])).toEqual(['a', 'c']);
    const { progress } = applyLevelTest(done(['a', 'b', 'c', 't1', 't2'], { t1: 0, t2: 0 }), journey, 't2');
    expect(Object.keys(progress.completed)).toEqual(['b']);
    expect(journeyState(journey, progress).levels[0].status).toBe('open');
  });

  it('ignores a repeat after the level was passed', () => {
    const journey = make('retry');
    const passed = applyLevelTest(done(['a', 'b', 'c', 't1', 't2']), journey, 't2').progress;
    expect(applyLevelTest(passed, journey, 't2').result).toBeNull();
  });
});

describe('level test and personalization', () => {
  const production = { environment: ['production' as const] };
  const journey = JourneySchema.parse({
    id: 'j', title: l('J'),
    levels: [{ id: 'l1', title: l('L1'), missionIds: ['a', 'p'], finalTest: { missionIds: ['t1', 'tp'], passScore: 0.7, onFail: 'review' } }],
    missions: [article('a', 'hr'), { ...article('p', 'hr'), audience: production }, article('t1', 'hr'), { ...article('tp', 'hr'), audience: production }],
  });
  const office = (ids: string[], scores: Record<string, number> = {}): Progress => ({ ...done(ids, scores), profile: { experience: 'first', environment: 'office' } });

  it('scores only the test missions the leader can see', () => {
    const { result } = applyLevelTest(office(['a', 't1']), journey, 't1');
    expect(result).toMatchObject({ passed: true, score: 1 });
  });

  it('reviews only lessons the leader can see', () => {
    expect(reviewLessons(journey, journey.levels[0], { experience: 'first', environment: 'office' })).toEqual(['a']);
    const failed = applyLevelTest(office(['a', 't1'], { t1: 0.2 }), journey, 't1');
    expect(journeyState(journey, failed.progress).levels[0].review).toEqual(['a']);
  });

  it('scores and reviews all shown missions when unlockAll is enabled', () => {
    expect(applyLevelTest(office(['a', 't1']), journey, 't1', { unlockAll: true }).result).toBeNull();
    const passed = applyLevelTest(office(['a', 'p', 't1', 'tp'], { t1: 0.6, tp: 0.8 }), journey, 'tp', { unlockAll: true });
    expect(passed.result).toMatchObject({ passed: true, score: 0.7 });

    const failed = applyLevelTest(office(['a', 'p', 't1', 'tp'], { t1: 0.2, tp: 0.2 }), journey, 'tp', { unlockAll: true });
    expect(failed.result).toMatchObject({ passed: false, score: 0.2 });
    expect(Object.keys(failed.progress.completed)).toEqual([]);
    expect(journeyState(journey, failed.progress, { unlockAll: true }).levels[0].review).toEqual(['a', 'p']);
  });
});

describe('XP across fail, review and retry (#124)', () => {
  const journey = make('review');
  const play = (p: Progress, id: string, score?: number) => {
    const mission = journey.missions.find((m) => m.id === id)!;
    return applyLevelTest(applyCompletion(p, journey, mission, { seconds: 60, score }), journey, id).progress;
  };
  const run = (p: Progress, steps: [string, number?][]) => steps.reduce((acc, [id, s]) => play(acc, id, s), p);

  it('pays no XP twice and still requires the review and a passed test', () => {
    // Lessons 10 XP each, test 4 + 6 XP: 40 XP, test fails at 0.5.
    let p = run(emptyProgress('u', 'j'), [['a'], ['b'], ['c'], ['t1', 0.4], ['t2', 0.6]]);
    expect(p.xp).toBe(40);
    expect(p.levelResults.l1.passed).toBe(false);

    // The review lessons come first, the test stays locked until they are done.
    const state = journeyState(journey, p).levels[0];
    expect(state.status).toBe('open');
    expect(state.test.every((m) => m.status === 'locked')).toBe(true);

    // Same and lower scores: no XP, the test fails again.
    p = run(p, [['a'], ['c'], ['t1', 0.4], ['t2', 0.2]]);
    expect(p.xp).toBe(40);
    expect(p.levelResults.l1).toMatchObject({ passed: false, attempts: 2 });
    expect(journeyState(journey, p).levels[1].status).toBe('locked');

    // Better score on t1 (0.4 -> 1): only the 6 XP difference. t2 at its best of 0.6: nothing.
    p = run(p, [['a'], ['c'], ['t1', 1], ['t2', 0.6]]);
    expect(p.xp).toBe(46);
    expect(p.levelResults.l1).toMatchObject({ passed: true, attempts: 3 });
    expect(journeyState(journey, p).levels[1].status).toBe('open');
  });
});
