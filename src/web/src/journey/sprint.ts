import type { JourneyState } from '../../../engine/unlock';
import { UNTIMED_MISSION_TYPES } from '../../../shared/schemas';
import type { Journey, Mission } from '../../../shared/types';

const MAX_TASKS = 3;

export interface SprintSession {
  pending: readonly Mission[];
  xp: number;
}

/** In-app minutes of a sprint. Meetings and real-life actions happen outside the app, so they do not count. */
export const sprintMinutes = (tasks: readonly Mission[]) =>
  tasks.filter((task) => !(UNTIMED_MISSION_TYPES as readonly string[]).includes(task.type))
    .reduce((sum, task) => sum + task.estMinutes, 0);

export function planSprint(journey: Journey, state: JourneyState): Mission[] {
  const missions = new Map(journey.missions.map((mission) => [mission.id, mission]));
  for (const phase of state.levels.flatMap((level) => [level.missions, level.test])) {
    const start = phase.findIndex((task) => task.id === state.next && task.status === 'available');
    if (start === -1) continue;

    const tasks = phase.slice(start).flatMap(({ id, status }) => {
      const mission = missions.get(id);
      return status !== 'done' && mission ? [mission] : [];
    });
    return tasks.slice(0, MAX_TASKS);
  }
  return [];
}

export function recordSprintTask(session: SprintSession | null, missionId: string, state: JourneyState, earnedXp: number): SprintSession | null {
  if (!session?.pending.some((task) => task.id === missionId)) return session;

  const statuses = new Map(state.levels.flatMap((level) => [...level.missions, ...level.test])
    .map(({ id, status }) => [id, status]));
  const remaining = session.pending.filter((task) => {
    const status = statuses.get(task.id);
    return task.id !== missionId && (status === 'available' || status === 'locked');
  });
  const nextAvailable = remaining.length > 0 && statuses.get(remaining[0].id) === 'available';
  return { pending: nextAvailable ? remaining : [], xp: session.xp + earnedXp };
}
