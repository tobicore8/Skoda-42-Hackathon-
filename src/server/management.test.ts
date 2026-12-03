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
  it('shows the three seeded units and an overall figure', () => {
    const m = build(cohort.users);
    expect(m.units.map((u) => u.unit)).toEqual(['Unit A', 'Unit B', 'Unit C']);
    expect(m.overall!.leaders).toBe(40);
    expect(m.privacy).toMatchObject({ hidden: false, mergedUnits: 0 });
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
    // Unit D gets 2 leaders, unit E gets 3: both are below k and together reach k.
    const users = cohort.users.map((u, i) => (i < 2 ? { ...u, unit: 'Unit D' } : i < 5 ? { ...u, unit: 'Unit E' } : u));
    const m = build(users);
    expect(m.units.map((u) => u.unit)).toEqual(['Unit A', 'Unit B', 'Unit C', 'other']);
    expect(m.units.find((u) => u.unit === 'other')!.kpis.leaders).toBe(K_ANONYMITY);
    expect(m.privacy.mergedUnits).toBe(2);
  });

  it('drops small units from every number when even the merged group is below k', () => {
    const m = build(withUnit(3, 'Unit D'));
    expect(m.units.map((u) => u.unit)).not.toContain('Unit D');
    expect(m.units.map((u) => u.unit)).not.toContain('other');
    expect(m.privacy).toMatchObject({ hidden: true, hiddenLeaders: 3 });
    expect(m.overall!.leaders).toBe(37); // 40 minus the 3 hidden leaders
  });

  it('has an 8-week trend and only topics with enough answers', () => {
    const m = build(cohort.users);
    expect(m.trend).toHaveLength(8);
    expect(m.trend.some((w) => w.completions > 0)).toBe(true);
    m.topicGaps.forEach((g) => expect(g.answers).toBeGreaterThanOrEqual(K_ANONYMITY));
  });

  it('handles an empty cohort', () => {
    const m = buildManagement(journey, [], [], [], now);
    expect(m.overall).toBeNull();
    expect(m.units).toEqual([]);
  });
});
