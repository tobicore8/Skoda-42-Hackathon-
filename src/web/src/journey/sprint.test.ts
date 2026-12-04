import { describe, expect, it } from 'vitest';
import sample from '../../../../config/journeys/sample.json';
import { JourneySchema } from '../../../shared/schemas';
import { emptyProgress, journeyState } from '../../../engine/unlock';
import { planSprint, recordSprintTask, sprintMinutes } from './sprint';

const journey = JourneySchema.parse(sample);
const progress = emptyProgress('test-leader', journey.id);
const done = { at: '2026-12-03T10:00:00.000Z', seconds: 60 };

describe('daily sprint', () => {
  it('counts only in-app minutes, not meetings or real-life actions', () => {
    const pick = (type: string) => journey.missions.find((m) => m.type === type)!;
    const quiz = pick('quiz');
    expect(sprintMinutes([quiz, pick('meeting'), pick('action')])).toBe(quiz.estMinutes);
  });

  it('previews at most three tasks, beginning at the next available task', () => {
    const state = journeyState(journey, progress);
    const tasks = planSprint(journey, state);
    expect(tasks.map(({ id }) => id)).toEqual(journey.levels[0].missionIds.slice(0, 3));
    expect(tasks[0].id).toBe(state.next);
  });

  it('omits hidden and completed lessons and keeps a final test separate', () => {
    const edited = structuredClone(journey);
    const [first, second, third] = edited.levels[0].missionIds;
    edited.missions.find(({ id }) => id === second)!.hidden = true;
    const afterFirst = { ...progress, completed: { [first]: done } };
    expect(planSprint(edited, journeyState(edited, afterFirst))[0].id).toBe(third);

    const finished = Object.fromEntries(edited.levels[0].missionIds.map((id) => [id, done]));
    expect(planSprint(edited, journeyState(edited, { ...progress, completed: finished })).map(({ id }) => id))
      .toEqual(edited.levels[0].finalTest.missionIds);
    expect(planSprint(edited, { levels: [], next: null })).toEqual([]);
  });

  it('adds earned XP only for planned tasks and finishes when the plan is done', () => {
    const tasks = planSprint(journey, journeyState(journey, progress)).slice(0, 2);
    const session = { pending: tasks, xp: 0 };
    const afterFirst = { ...progress, completed: { [tasks[0].id]: done } };
    const state = journeyState(journey, afterFirst);
    expect(recordSprintTask(session, 'unrelated', state, 10)).toBe(session);
    const advanced = recordSprintTask(session, tasks[0].id, state, 8);
    expect(advanced).toEqual({ pending: [tasks[1]], xp: 8 });
    expect(recordSprintTask(advanced, tasks[1].id, state, 10)).toEqual({ pending: [], xp: 18 });
  });

  it('removes a planned test task completed out of order from the path', () => {
    const edited = structuredClone(journey);
    const level = edited.levels[0];
    const secondTest = 'quiz-team-basics';
    level.missionIds = level.missionIds.filter((id) => id !== secondTest);
    level.finalTest.missionIds.push(secondTest);
    const completed = Object.fromEntries(level.missionIds.map((id) => [id, done]));
    const before = journeyState(edited, { ...progress, completed });
    const tasks = planSprint(edited, before);
    expect(tasks.map(({ id }) => id)).toEqual(level.finalTest.missionIds);
    const after = journeyState(edited, { ...progress, completed: { ...completed, [secondTest]: done } });
    expect(recordSprintTask({ pending: tasks, xp: 0 }, secondTest, after, 12))
      .toEqual({ pending: [tasks[0]], xp: 12 });
  });

  it('ends the session when the next planned task stays locked', () => {
    const tasks = planSprint(journey, journeyState(journey, progress));
    const blockedState = journeyState(journey, progress);
    expect(recordSprintTask({ pending: tasks, xp: 0 }, tasks[0].id, blockedState, 5))
      .toEqual({ pending: [], xp: 5 });
  });
});
