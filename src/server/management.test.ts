import { describe, expect, it } from 'vitest';
import { buildCohort, COHORT_END } from './cohort';
import { buildManagement, K_ANONYMITY } from './management';
import { readJourney, type StoredUser } from './storage';

const journey = readJourney('config/journeys', 'sample')!;
const cohort = buildCohort(journey);
const now = Date.parse(COHORT_END);
const build = (users: StoredUser[]) => buildManagement(journey, users, cohort.progress, cohort.events, now);

/** Moves the first n cohort leaders to another unit, keeping progress and events. */
const withUnit = (n: number, unit: string): StoredUser[] =>
  cohort.users.map((u, i) => (i < n ? { ...u, unit } : u));

describe('management dashboard', () => {
  it('shows the three seeded units of 5 or more and hides the small seeded unit (#139)', () => {
    const m = build(cohort.users);
    expect(m.units.map((u) => u.unit)).toEqual(['Unit A', 'Unit B', 'Unit C']);
    expect(m.overall!.leaders).toBe(37); // Unit D has 3 leaders: below k, alone in the merged group, so hidden
    expect(m.privacy).toMatchObject({ hidden: true, hiddenLeaders: 3, mergedUnits: 1 });
  });

  it('contains no names and no user ids', () => {
    const json = JSON.stringify(build(cohort.users));
    for (const u of cohort.users) {
      expect(json).not.toContain(u.id);
      expect(json).not.toContain(u.displayName);
    }
  });

  it('keeps every figure in range', () => {
    const { units } = build(cohort.users);
    for (const { kpis } of units) {
      for (const v of [kpis.completionRate, kpis.activeShare7d, kpis.levelTestPassRate ?? 0, kpis.positiveRatingShare ?? 0]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('merges units smaller than k into one group', () => {
    // The seeded Unit D (3 leaders) plus a new Unit E with 2 leaders: both below k, together k.
    const users = cohort.users.map((u, i) => (i < 2 ? { ...u, unit: 'Unit E' } : u));
    const m = build(users);
    expect(m.units.map((u) => u.unit)).toEqual(['Unit A', 'Unit B', 'Unit C', 'other']);
    expect(m.units.find((u) => u.unit === 'other')!.kpis.leaders).toBe(K_ANONYMITY);
    expect(m.privacy.mergedUnits).toBe(2);
  });

  it('drops small units from every number when even the merged group is below k', () => {
    const m = build(withUnit(1, 'Unit X')); // Unit X (1) and the seeded Unit D (3): together 4, below k
    expect(m.units.map((u) => u.unit)).not.toContain('Unit X');
    expect(m.units.map((u) => u.unit)).not.toContain('Unit D');
    expect(m.units.map((u) => u.unit)).not.toContain('other');
    expect(m.privacy).toMatchObject({ hidden: true, hiddenLeaders: 4 });
    expect(m.overall!.leaders).toBe(36); // 40 minus the 4 hidden leaders
  });

  it('has an 8-week trend and only topics with enough answers', () => {
    const m = build(cohort.users);
    expect(m.trend).toHaveLength(8);
    expect(m.trend.some((w) => w.completions > 0)).toBe(true);
    m.topicGaps.forEach((g) => expect(g.answers).toBeGreaterThanOrEqual(K_ANONYMITY));
  });

  it('counts as active only progress in the journey, not a login, like the HR stuck list (#139)', () => {
    const leader = { ...cohort.users[0], unit: 'Unit Q' };
    const others = Array.from({ length: 4 }, (_, i) => ({ ...cohort.users[i + 1], unit: 'Unit Q' }));
    const team = [leader, ...others];
    const ids = new Set(team.map((u) => u.id));
    const at = new Date(now - 86400000).toISOString();
    const missionId = journey.missions[0].id;
    const events = [
      { type: 'login' as const, userId: leader.id, at },
      { type: 'mission_completed' as const, userId: others[0].id, missionId, at },
    ];
    const m = buildManagement(journey, team, cohort.progress.filter((p) => ids.has(p.userId)), events, now);
    expect(m.units[0].kpis.activeShare7d).toBe(0.2); // 1 of 5: the login alone does not count
  });

  it('handles an empty cohort', () => {
    const m = buildManagement(journey, [], [], [], now);
    expect(m.overall).toBeNull();
    expect(m.units).toEqual([]);
  });
});
