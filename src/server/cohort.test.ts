import { describe, expect, it } from 'vitest';
import { readJourney } from './storage';
import { AppEventSchema, ProgressSchema } from '../shared/schemas';
import { buildCohort, COHORT_END } from './cohort';
import { missingTopics } from './missingTopics';

const journey = readJourney('config/journeys', 'sample')!;
const cohort = buildCohort(journey);

describe('synthetic cohort', () => {
  it('has about 40 leaders in 3 units', () => {
    expect(cohort.users).toHaveLength(40);
    expect(new Set(cohort.users.map((u) => u.unit)).size).toBe(3);
  });

  it('is deterministic', () => {
    expect(buildCohort(journey)).toEqual(cohort);
  });

  it('produces valid progress and events within the last 8 weeks', () => {
    cohort.progress.forEach((p) => expect(ProgressSchema.safeParse(p).success).toBe(true));
    cohort.events.forEach((e) => expect(AppEventSchema.safeParse(e).success).toBe(true));
    const earliest = new Date(COHORT_END).getTime() - 8 * 7 * 86400000;
    expect(cohort.events.every((e) => new Date(e.at).getTime() >= earliest && new Date(e.at) <= new Date(COHORT_END))).toBe(true);
  });

  it('cannot be used to log in and has a mix of progress', () => {
    expect(cohort.users.every((u) => u.passwordHash === 'disabled')).toBe(true);
    const done = cohort.progress.map((p) => Object.keys(p.completed).length);
    expect(Math.max(...done)).toBeGreaterThan(Math.min(...done));
  });

  it('covers the event types the dashboards need', () => {
    const types = new Set(cohort.events.map((e) => e.type));
    for (const t of ['login', 'mission_started', 'mission_completed', 'rating']) expect(types.has(t as never)).toBe(true);
  });

  it('has missing topics that HR can see in the demo', () => {
    const topics = missingTopics(cohort.events).map((t) => t.topic);
    expect(topics).toContain('overtime approval');
    expect(topics).toContain('shift handover');
  });
});
