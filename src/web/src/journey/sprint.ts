import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission } from '../../../shared/types';

const MAX_TASKS = 3;

export interface SprintSession {
  pending: readonly Mission[];
  xp: number;
}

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
  if (!session || session.pending[0]?.id !== missionId) return session;

  const pending = session.pending.slice(1);
  const statuses = state.levels.flatMap((level) => [...level.missions, ...level.test]);
  const remaining = pending.filter((task) => statuses.some(({ id, status }) => id === task.id && status !== 'done'));
  const nextAvailable = statuses.some(({ id, status }) => id === remaining[0]?.id && status === 'available');
  return { pending: nextAvailable ? remaining : [], xp: session.xp + earnedXp };
}
