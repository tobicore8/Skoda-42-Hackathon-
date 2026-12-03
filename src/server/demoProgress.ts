// Progress for the demo login (docs/DEMO.md): everything before the scenario mission is done, so the presenter
// can show the scenario, the meeting and a level test live. Built with the real game rules.
import { applyLevelTest } from '../engine/levelTest';
import { applyCompletion } from '../engine/rules';
import { emptyProgress, journeyState } from '../engine/unlock';
import type { Journey, Progress } from '../shared/types';

const DAY = 86_400_000;

/**
 * Completes, in path order and with full score, every mission this profile sees until `stopAt` is the next one.
 * One level per day, the current level yesterday, so the streak looks like real use and today's goal is still open.
 */
export function buildDemoProgress(journey: Journey, userId: string, profile: Progress['profile'], stopAt: string, now = new Date()): Progress {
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
  return progress;
}
