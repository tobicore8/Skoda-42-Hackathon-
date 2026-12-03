import { describe, expect, it } from 'vitest';
import { journeyState } from '../engine/unlock';
import { ProgressSchema } from '../shared/schemas';
import { buildDemoProgress } from './demoProgress';
import { readJourney } from './storage';

const journey = readJourney('config/journeys', 'first-90-days')!;
const profile = { experience: 'first', environment: 'production' } as const;
const now = new Date('2026-12-04T08:00:00Z');

describe('buildDemoProgress', () => {
  it('passes the first levels and stops right before the given mission', () => {
    const progress = buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', now);
    expect(ProgressSchema.parse(progress)).toEqual(progress);
    expect(progress.levelResults).toMatchObject({ 'level-1': { passed: true }, 'level-2': { passed: true } });
    const state = journeyState(journey, progress);
    expect(state.levels.map((l) => l.status)).toEqual(['passed', 'passed', 'open']);
    expect(state.next).toBe('scenario-conflict-shift');
    expect(progress.completed).toHaveProperty('reflect-conflict');
    expect(progress.xp).toBeGreaterThan(0);
    expect(progress.profile).toEqual(profile);
  });

  it('completes only missions this profile sees', () => {
    const progress = buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', now);
    expect(progress.completed).toHaveProperty('quiz-safety-basics');
    expect(progress.completed).not.toHaveProperty('quiz-safety-office');
  });

  it('rejects a mission that is not in the journey', () => {
    expect(() => buildDemoProgress(journey, 'user-demo', profile, 'nope', now)).toThrow();
  });

  it('is deterministic', () => {
    expect(buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', now)).toEqual(buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', now));
  });
});
