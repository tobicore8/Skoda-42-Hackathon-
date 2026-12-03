// Progress for the demo login (docs/DEMO.md), built with the normal scoring and unlock rules.
import { applyLevelTest } from '../engine/levelTest';
import { applyCompletion } from '../engine/rules';
import { emptyProgress, journeyState, visibleIds } from '../engine/unlock';
import type { Journey, Progress } from '../shared/types';

const DAY = 86_400_000;

interface DemoProgressOptions {
  now?: Date;
  alsoComplete?: string;
}

/**
 * Completes, in path order and with full score, every mission this profile sees until `stopAt` is the next one.
 * One level per day, the current level yesterday, so the streak looks like real use and today's goal is still open.
 * The demo seed can also prepare one later lesson in the same level. Live missions still follow normal order.
 */
export function buildDemoProgress(
  journey: Journey, userId: string, profile: Progress['profile'], stopAt: string,
  { now = new Date(), alsoComplete }: DemoProgressOptions = {},
): Progress {
  let progress: Progress = { ...emptyProgress(userId, journey.id), profile };
  const stopLevel = journey.levels.findIndex((l) => [...l.missionIds, ...l.finalTest.missionIds].includes(stopAt));
  if (stopLevel < 0) throw new Error(`Mission ${stopAt} is not in journey ${journey.id}`);
  for (let guard = 0; guard < 500; guard++) {
    const state = journeyState(journey, progress);
    if (!state.next || state.next === stopAt) break;
    const index = state.levels.findIndex((l) => [...l.missions, ...l.test].some((m) => m.id === state.next));
    const mission = journey.missions.find((m) => m.id === state.next)!;
    const at = new Date(now.getTime() - (stopLevel + 1 - index) * DAY);
    progress = applyCompletion(progress, journey, mission, { seconds: mission.estMinutes * 60, score: 1 }, at);
    progress = applyLevelTest(progress, journey, mission.id).progress;
  }
  if (!alsoComplete) return progress;

  const level = journey.levels[stopLevel];
  const stopLesson = level.missionIds.indexOf(stopAt);
  const laterLessons = level.missionIds.slice(stopLesson + 1);
  const prepared = journey.missions.find((mission) => mission.id === alsoComplete);
  if (stopLesson < 0 || !prepared || prepared.type === 'meeting' || !visibleIds(journey, laterLessons, profile).includes(alsoComplete)) {
    throw new Error(`Cannot prepare mission ${alsoComplete} after ${stopAt} in journey ${journey.id}`);
  }
  const yesterday = new Date(now.getTime() - DAY);
  return applyCompletion(progress, journey, prepared, { seconds: prepared.estMinutes * 60, score: 1 }, yesterday);
}
