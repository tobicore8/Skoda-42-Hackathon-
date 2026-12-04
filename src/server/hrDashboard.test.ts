import { describe, expect, it } from 'vitest';
import { emptyProgress, visibleIds } from '../engine/unlock';
import type { AppEvent, Progress, User } from '../shared/types';
import { buildCohort } from './cohort';
import { hrOverview, leaderDetail, STUCK_DAYS } from './hrDashboard';
import { readJourney } from './storage';

const journey = readJourney('config/journeys', 'sample')!;
const now = new Date('2026-12-04T12:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
const quiz = journey.missions.find((m) => m.type === 'quiz')!;
const [m1, m2] = journey.missions;

const users: User[] = [
  { id: 'a', role: 'leader', displayName: 'Leader A', unit: 'Unit A' },
  { id: 'b', role: 'leader', displayName: 'Leader B', unit: 'Unit B' },
  { id: 'hr', role: 'hr', displayName: 'HR' },
];
const progressA: Progress = {
  ...emptyProgress('a', journey.id),
  completed: { [m1.id]: { at: daysAgo(1), seconds: 60 } },
  levelResults: { [journey.levels[0].id]: { score: 0.9, passed: true, attempts: 2 } },
};
const events: AppEvent[] = [
  { type: 'login', userId: 'a', at: daysAgo(1) },
  { type: 'login', userId: 'b', at: daysAgo(STUCK_DAYS + 2) },
  { type: 'mission_started', userId: 'b', missionId: m2.id, at: daysAgo(STUCK_DAYS + 2) },
  { type: 'mission_completed', userId: 'a', missionId: m1.id, at: daysAgo(1), payload: { seconds: 60 } },
  { type: 'rating', userId: 'a', missionId: m1.id, at: daysAgo(1), payload: { rating: -1 } },
  { type: 'rating', userId: 'b', missionId: m1.id, at: daysAgo(9), payload: { rating: -1 } },
  { type: 'rating', userId: 'b', missionId: m2.id, at: daysAgo(9), payload: { rating: 1 } },
  { type: 'assistant_asked', userId: 'a', at: daysAgo(1), payload: { missionId: quiz.id, questionIndex: 0 } },
  { type: 'assistant_asked', userId: 'b', at: daysAgo(9), payload: { missionId: quiz.id, questionIndex: 0 } },
  { type: 'assistant_asked', userId: 'hr', at: daysAgo(1), payload: { missionId: quiz.id, questionIndex: 0 } },
];
const input = { journey, users, progress: [progressA], events, now };

describe('hrOverview', () => {
  it('lists only leaders, with progress, last activity and stuck flag', () => {
    const { leaders } = hrOverview(input);
    expect(leaders.map((l) => l.id)).toEqual(['b', 'a']); // stuck leaders first
    const [b, a] = leaders;
    expect(b).toMatchObject({ displayName: 'Leader B', unit: 'Unit B', completed: 0, stuck: true, lastActive: daysAgo(STUCK_DAYS + 2) });
    expect(a).toMatchObject({ completed: 1, stuck: false, levelsPassed: 1, testAttempts: 2 });
    expect(a.total).toBeGreaterThan(1);
  });

  it('flags a leader with no activity at all as stuck', () => {
    const { leaders } = hrOverview({ ...input, progress: [], events: [] });
    expect(leaders.every((l) => l.stuck && l.lastActive === null)).toBe(true);
  });

  it('hides developer showroom accounts (canUnlockAll) from the HR cohort (#135)', () => {
    const dev = { id: 'user-dev', role: 'leader' as const, displayName: 'Max Mustermann (dev)', unit: 'Unit A', canUnlockAll: true };
    const { leaders } = hrOverview({ ...input, users: [...users, dev] });
    expect(leaders.map((l) => l.id)).not.toContain('user-dev');
  });

  it('does not count an HR reminder as leader activity', () => {
    const reminder: AppEvent = { type: 'reminder_sent', userId: 'b', at: daysAgo(0), payload: { by: 'hr' } };
    const b = hrOverview({ ...input, events: [...events, reminder] }).leaders.find((l) => l.id === 'b')!;
    expect(b).toMatchObject({ stuck: true, lastActive: daysAgo(STUCK_DAYS + 2) });
  });

  it('does not count a mission started recently as skipped', () => {
    const recent: AppEvent = { type: 'mission_started', userId: 'a', missionId: m2.id, at: daysAgo(1) };
    expect(hrOverview({ ...input, events: [...events, recent] }).content.mostSkipped[0]).toMatchObject({ id: m2.id, skipped: 1 });
  });

  it('counts only progress in this journey as activity, not logins or other journeys', () => {
    const noise: AppEvent[] = [
      { type: 'login', userId: 'b', at: daysAgo(0) },
      { type: 'mission_completed', userId: 'b', missionId: 'other-journey-mission', at: daysAgo(0), payload: { seconds: 1 } },
    ];
    const b = hrOverview({ ...input, events: [...events, ...noise] }).leaders.find((l) => l.id === 'b')!;
    expect(b).toMatchObject({ stuck: true, lastActive: daysAgo(STUCK_DAYS + 2) });
  });

  it('counts pending meetings', () => {
    const meetings = journey.missions.filter((m) => m.type === 'meeting').length;
    expect(hrOverview(input).leaders[0].pendingMeetings).toBe(meetings);
  });

  it('shows per level how many leaders passed the final test', () => {
    const { levels } = hrOverview(input);
    expect(levels[0]).toMatchObject({ id: journey.levels[0].id, passed: 1, leaders: 2 });
    const inLevel = journey.levels[0].missionIds.length + journey.levels[0].finalTest.missionIds.length;
    expect(levels[0].missionsDone).toBeCloseTo(1 / (2 * inLevel)); // leader a did 1 of the level's missions, b none
  });

  it('flags finished leaders', () => {
    const passedAll = Object.fromEntries(journey.levels.map((l) => [l.id, { score: 1, passed: true, attempts: 1 }]));
    const view = hrOverview({ ...input, progress: [{ ...progressA, levelResults: passedAll }] });
    expect(view.leaders.find((l) => l.id === 'a')!.finished).toBe(true);
    expect(view.leaders.find((l) => l.id === 'b')!.finished).toBe(false);
  });

  it('filters by unit, including content stats', () => {
    const view = hrOverview({ ...input, unit: 'Unit A' });
    expect(view.leaders.map((l) => l.id)).toEqual(['a']);
    expect(view.units).toEqual(['Unit A', 'Unit B']);
    expect(view.askedQuestions[0].count).toBe(1);
  });

  it('ranks the most asked quiz questions by leaders with the question text', () => {
    const [top] = hrOverview(input).askedQuestions;
    expect(top).toMatchObject({ missionId: quiz.id, questionIndex: 0, count: 2 });
    expect(top.question).toEqual(quiz.type === 'quiz' && quiz.config.questions[0].q);
  });

  it('ignores asked questions that no longer exist in the journey', () => {
    const stale: AppEvent = { type: 'assistant_asked', userId: 'a', at: daysAgo(1), payload: { missionId: quiz.id, questionIndex: 99 } };
    expect(hrOverview({ ...input, events: [stale] }).askedQuestions).toEqual([]);
  });

  it('reports lowest rated, most skipped and slowest missions', () => {
    const { content } = hrOverview(input);
    expect(content.lowestRated[0]).toMatchObject({ id: m1.id, up: 0, down: 2 });
    expect(content.mostSkipped[0]).toMatchObject({ id: m2.id, skipped: 1 });
    expect(content.slowest).toEqual([]); // 60 s is within plan, so nothing is slow
    const slow: AppEvent = { type: 'mission_completed', userId: 'a', missionId: m2.id, at: daysAgo(1), payload: { seconds: m2.estMinutes * 60 * 2 } };
    expect(hrOverview({ ...input, events: [...events, slow] }).content.slowest[0]).toMatchObject({ id: m2.id, overPlan: 1 });
  });

  it('gives every list something to show for the synthetic cohort', () => {
    const cohort = buildCohort(journey);
    const view = hrOverview({ journey, users: cohort.users, progress: cohort.progress, events: cohort.events, now });
    expect(view.leaders).toHaveLength(40);
    expect(view.leaders.some((l) => l.stuck)).toBe(true);
    expect(view.askedQuestions.length).toBeGreaterThan(0);
    expect(view.content.lowestRated.length).toBeGreaterThan(0);
    expect(view.content.mostSkipped.length).toBeGreaterThan(0);
    expect(view.content.slowest[0].overPlan).toBeGreaterThan(0.5);
    expect(JSON.stringify(view)).not.toContain('passwordHash');
  });
});

describe('hrOverview counts per profile (#122)', () => {
  const f90 = readJourney('config/journeys', 'first-90-days')!;
  const production = { experience: 'first', environment: 'production' } as const;
  const office = { experience: 'first', environment: 'office' } as const;
  const leader = (id: string, profile: Progress['profile']) => ({ id, role: 'leader' as const, displayName: id, profile });
  // A leader who completed every mission their profile shows, as the leader app would let them.
  const allDone = (id: string, profile: Progress['profile']): Progress => ({
    ...emptyProgress(id, f90.id),
    profile,
    completed: Object.fromEntries(
      visibleIds(f90, f90.levels.flatMap((l) => [...l.missionIds, ...l.finalTest.missionIds]), profile)
        .map((m) => [m, { at: daysAgo(1), seconds: 60 }]),
    ),
  });

  it('shows 100 % for first-time production and office leaders who did everything assigned', () => {
    const view = hrOverview({
      journey: f90, now, events: [],
      users: [leader('p', production), leader('o', office)],
      progress: [allDone('p', production), allDone('o', office)],
    });
    const [p, o] = ['p', 'o'].map((id) => view.leaders.find((l) => l.id === id)!);
    expect(p.total).not.toBe(o.total); // the two profiles really get different missions
    expect(p.completed).toBe(p.total);
    expect(o.completed).toBe(o.total);
    expect(p.pendingMeetings).toBe(0);
    for (const level of view.levels) expect(level.missionsDone).toBe(1);
  });

  it('takes the profile HR set on the user over the one stored with the progress', () => {
    const view = hrOverview({ journey: f90, now, events: [], users: [leader('p', production)], progress: [allDone('p', office)] });
    expect(view.leaders[0].total).toBe(visibleIds(f90, f90.levels.flatMap((l) => [...l.missionIds, ...l.finalTest.missionIds]), production).length);
  });
});

describe('leaderDetail', () => {
  it('lists completed missions with time and score and the level results', () => {
    const detail = leaderDetail(journey, users[0], progressA);
    expect(detail.completed).toEqual([{ id: m1.id, title: m1.title, at: daysAgo(1), seconds: 60 }]);
    expect(detail.levels[0]).toMatchObject({ id: journey.levels[0].id, score: 0.9, passed: true, attempts: 2 });
  });
});
