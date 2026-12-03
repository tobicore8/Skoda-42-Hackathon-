import { describe, expect, it } from 'vitest';
import type { Journey, Mission, MissionType, Progress } from '../shared/types';
import { applyCompletion, awardBadges, dayKey, rankFor, SURVIVED_SCORE, todayMinutesAt } from './rules';
import { emptyProgress } from './unlock';

const l = (en: string) => ({ en, cs: en });
const mission = (id: string, type: MissionType = 'article', xp = 10): Mission => ({
  id, type, topic: 'team', title: l(id), summary: l(id), xp, estMinutes: 2, config: {},
} as unknown as Mission);

const missions = [mission('a1'), mission('q1', 'quiz', 20), mission('s1', 'scenario', 30), mission('m1', 'meeting', 50)];
const journey = { id: 'j', title: l('J'), levels: [], missions } as unknown as Journey;
const byId = (id: string) => missions.find((m) => m.id === id)!;

// Prague is UTC+1 in December.
const at = (iso: string) => new Date(iso);
const DAY1 = at('2026-12-03T09:00:00Z');
const DAY2 = at('2026-12-04T09:00:00Z');
const DAY4 = at('2026-12-06T09:00:00Z');

const run = (steps: [string, { seconds: number; score?: number }, Date][], start: Progress = emptyProgress('u', 'j')) =>
  steps.reduce((p, [id, result, now]) => applyCompletion(p, journey, byId(id), result, now), start);

describe('XP', () => {
  it('gives the mission XP on the first completion', () => {
    expect(run([['a1', { seconds: 60 }, DAY1]]).xp).toBe(10);
  });

  it('scales XP by score', () => {
    expect(run([['q1', { seconds: 60, score: 0.5 }, DAY1]]).xp).toBe(10);
  });

  it('gives no XP for repeating a mission, only the gain of a better score', () => {
    expect(run([['a1', { seconds: 60 }, DAY1], ['a1', { seconds: 60 }, DAY1]]).xp).toBe(10);
    expect(run([['q1', { seconds: 60, score: 0.5 }, DAY1], ['q1', { seconds: 60, score: 1 }, DAY1]]).xp).toBe(20);
    expect(run([['q1', { seconds: 60, score: 1 }, DAY1], ['q1', { seconds: 60, score: 0 }, DAY1]]).xp).toBe(20);
  });

  it('keeps the best score when a retry is worse', () => {
    const p = run([['q1', { seconds: 60, score: 1 }, DAY1], ['q1', { seconds: 30, score: 0 }, DAY1]]);
    expect(p.completed.q1.score).toBe(1);
  });
});

describe('rankFor', () => {
  it('starts at rank 1 with the bar empty', () => {
    expect(rankFor(0)).toEqual({ rank: 1, xpInRank: 0, xpForNext: 50 });
  });

  it('moves up at each threshold and reports progress inside the rank', () => {
    expect(rankFor(49).rank).toBe(1);
    expect(rankFor(50)).toEqual({ rank: 2, xpInRank: 0, xpForNext: 70 });
    expect(rankFor(130)).toMatchObject({ rank: 3, xpInRank: 10 });
  });

  it('has no next rank at the top', () => {
    expect(rankFor(100000).xpForNext).toBeNull();
  });
});

describe('streak and today', () => {
  it('starts a streak of 1 and counts today minutes', () => {
    const p = run([['a1', { seconds: 90 }, DAY1]]);
    expect(p.streakDays).toBe(1);
    expect(p.todayMinutes).toBe(1.5);
  });

  it('adds minutes on the same day without growing the streak', () => {
    const p = run([['a1', { seconds: 60 }, DAY1], ['q1', { seconds: 120 }, DAY1]]);
    expect(p.streakDays).toBe(1);
    expect(p.todayMinutes).toBe(3);
  });

  it('grows the streak on the next day and resets today minutes', () => {
    const p = run([['a1', { seconds: 60 }, DAY1], ['q1', { seconds: 30 }, DAY2]]);
    expect(p.streakDays).toBe(2);
    expect(p.todayMinutes).toBe(0.5);
  });

  it('restarts the streak after a missed day', () => {
    expect(run([['a1', { seconds: 60 }, DAY1], ['q1', { seconds: 60 }, DAY2], ['s1', { seconds: 60 }, DAY4]]).streakDays).toBe(1);
  });

  it('reads today minutes as 0 on a later day before anything is done', () => {
    const p = run([['a1', { seconds: 120 }, DAY1]]);
    expect(todayMinutesAt(p, at('2026-12-03T20:00:00Z'))).toBe(2);
    expect(todayMinutesAt(p, DAY2)).toBe(0);
  });

  it('uses Prague days, not UTC days', () => {
    // 23:30 UTC on 3 Dec is already 4 Dec in Prague.
    expect(dayKey(at('2026-12-03T23:30:00Z'))).toBe('2026-12-04');
    expect(run([['a1', { seconds: 60 }, DAY1], ['q1', { seconds: 60 }, at('2026-12-03T23:30:00Z')]]).streakDays).toBe(2);
  });
});

describe('badges', () => {
  it('awards first-mission once', () => {
    const p = run([['a1', { seconds: 60 }, DAY1], ['q1', { seconds: 60 }, DAY1]]);
    expect(p.badges.filter((b) => b === 'first-mission')).toHaveLength(1);
  });

  it('awards first-level when a level test is passed', () => {
    const p = { ...emptyProgress('u', 'j'), levelResults: { l1: { score: 1, passed: true, attempts: 1 } } };
    expect(awardBadges(p, journey).badges).toContain('first-level');
    const failed = { ...p, levelResults: { l1: { score: 0.2, passed: false, attempts: 1 } } };
    expect(awardBadges(failed, journey).badges).not.toContain('first-level');
  });

  it('awards all-types when every mission type of the journey is done', () => {
    const three = run([['a1', { seconds: 1 }, DAY1], ['q1', { seconds: 1 }, DAY1], ['s1', { seconds: 1 }, DAY1]]);
    expect(three.badges).not.toContain('all-types');
    expect(run([['m1', { seconds: 1 }, DAY1]], three).badges).toContain('all-types');
  });

  it('ignores draft missions for all-types', () => {
    const withVideo = (status: 'draft' | 'published') =>
      ({ ...journey, missions: [...missions, { ...mission('v1', 'video'), status }] }) as Journey;
    const done = run([['a1', { seconds: 1 }, DAY1], ['q1', { seconds: 1 }, DAY1], ['s1', { seconds: 1 }, DAY1], ['m1', { seconds: 1 }, DAY1]]);
    const p = { ...done, badges: [] };
    expect(awardBadges(p, withVideo('draft')).badges).toContain('all-types');
    expect(awardBadges(p, withVideo('published')).badges).not.toContain('all-types');
  });

  it('awards streak-3 on the third day in a row', () => {
    const two = run([['a1', { seconds: 1 }, DAY1], ['q1', { seconds: 1 }, DAY2]]);
    expect(two.badges).not.toContain('streak-3');
    expect(run([['s1', { seconds: 1 }, at('2026-12-05T09:00:00Z')]], two).badges).toContain('streak-3');
  });

  it('awards scenario-survived only for a scenario score at or above the survival line', () => {
    expect(run([['s1', { seconds: 1, score: SURVIVED_SCORE - 0.1 }, DAY1]]).badges).not.toContain('scenario-survived');
    expect(run([['s1', { seconds: 1, score: SURVIVED_SCORE }, DAY1]]).badges).toContain('scenario-survived');
  });

  it('awards real-meeting for a completed meeting mission', () => {
    expect(run([['m1', { seconds: 1 }, DAY1]]).badges).toContain('real-meeting');
  });

  it('never takes a badge away', () => {
    const p = { ...emptyProgress('u', 'j'), badges: ['streak-3'] };
    expect(awardBadges(p, journey).badges).toContain('streak-3');
  });
});
