import { describe, expect, it } from 'vitest';
import { applyCompletion } from '../engine/rules';
import { journeyState, missionStatus } from '../engine/unlock';
import { ProgressSchema } from '../shared/schemas';
import { buildDemoProgress } from './demoProgress';
import { readJourney } from './storage';

const journey = readJourney('config/journeys', 'first-90-days')!;
const profile = { experience: 'first', environment: 'production' } as const;
const now = new Date('2026-12-04T08:00:00Z');

describe('buildDemoProgress', () => {
  it('passes the first levels and stops right before the given mission', () => {
    const progress = buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', { now });
    expect(ProgressSchema.parse(progress)).toEqual(progress);
    expect(progress.levelResults).toMatchObject({ 'level-1': { passed: true }, 'level-2': { passed: true } });
    const state = journeyState(journey, progress);
    expect(state.levels.map((l) => l.status)).toEqual(['passed', 'passed', 'open', 'locked']);
    expect(state.next).toBe('scenario-conflict-shift');
    expect(progress.completed).toHaveProperty('reflect-conflict');
    expect(progress.xp).toBeGreaterThan(0);
    expect(progress.profile).toEqual(profile);
  });

  it('completes only missions this profile sees', () => {
    const progress = buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', { now });
    expect(progress.completed).toHaveProperty('quiz-safety-basics');
    expect(progress.completed).not.toHaveProperty('quiz-safety-office');
  });

  it('opens the level 3 test after the live scenario and meeting', () => {
    const scenario = journey.missions.find(({ id }) => id === 'scenario-conflict-shift')!;
    const meeting = journey.missions.find(({ id }) => id === 'meeting-hrbp')!;
    const test = 'quiz-level-3-test';
    const progress = buildDemoProgress(journey, 'user-demo', profile, scenario.id, { now, alsoComplete: 'scenario-feedback-coach' });
    expect(ProgressSchema.parse(progress)).toEqual(progress);
    expect(journeyState(journey, progress).next).toBe(scenario.id);
    expect(missionStatus(journey, progress, meeting.id)).toBe('locked');

    const afterScenario = applyCompletion(progress, journey, scenario, { seconds: 120, score: 0.75 }, now);
    expect(journeyState(journey, afterScenario).next).toBe(meeting.id);
    expect(missionStatus(journey, afterScenario, test)).toBe('locked');

    const afterMeeting = applyCompletion(afterScenario, journey, meeting, { seconds: 60 }, now);
    expect(journeyState(journey, afterMeeting).next).toBe(test);
    expect(missionStatus(journey, afterMeeting, test)).toBe('available');
    expect(progress.completed).toHaveProperty('scenario-feedback-coach');
    expect(progress.completed).not.toHaveProperty(scenario.id);
    expect(progress.completed).not.toHaveProperty(meeting.id);
  });

  it('can stop at the HR meeting with Boot & Wasser done (make demo-reset)', () => {
    const progress = buildDemoProgress(journey, 'user-demo', profile, 'meeting-hrbp', { now, alsoComplete: 'scenario-feedback-coach' });
    expect(ProgressSchema.parse(progress)).toEqual(progress);
    expect(journeyState(journey, progress).next).toBe('meeting-hrbp');
    expect(progress.completed).toHaveProperty('scenario-conflict-shift');
    expect(progress.completed).toHaveProperty('scenario-feedback-coach');
    expect(progress.completed).not.toHaveProperty('meeting-hrbp');
    expect(missionStatus(journey, progress, 'quiz-level-3-test')).toBe('locked');
  });

  it('rejects a mission that is not in the journey', () => {
    expect(() => buildDemoProgress(journey, 'user-demo', profile, 'nope', { now })).toThrow();
  });

  it('is deterministic', () => {
    const options = { now, alsoComplete: 'scenario-feedback-coach' };
    expect(buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', options))
      .toEqual(buildDemoProgress(journey, 'user-demo', profile, 'scenario-conflict-shift', options));
  });
});
