// Unlock rules for a journey. Pure functions, used by the server (to reject locked completions)
// and by the web app (to draw the path). Missions whose audience does not match the profile are left out.
import type { Journey, Level, Mission, Progress } from '../shared/types';
import { matchesAudience } from './audience';

/** Leaders never see hidden missions or drafts (status missing = published). */
export const isShown = (m: Mission) => !m.hidden && m.status !== 'draft';

export type MissionStatus = 'unknown' | 'hidden' | 'locked' | 'available' | 'done';
/** open = lessons to do, test = lessons done and the final test waits, passed = final test passed. */
export type LevelStatus = 'locked' | 'open' | 'test' | 'passed';

export interface LevelState {
  id: string;
  status: LevelStatus;
  missions: { id: string; status: MissionStatus }[];
  test: { id: string; status: MissionStatus }[];
}
export interface JourneyState { levels: LevelState[]; next: string | null }

export const emptyProgress = (userId: string, journeyId: string): Progress => ({
  userId,
  journeyId,
  profile: { experience: 'first', environment: 'office' },
  completed: {},
  xp: 0,
  badges: [],
  streakDays: 0,
  dailyGoalMinutes: 5,
  todayMinutes: 0,
  levelResults: {},
});

const levelPassed = (p: Progress, levelId: string) => p.levelResults[levelId]?.passed === true;

/** A level is open when the levels it requires are passed. Without requiresLevels, the previous level is the gate. */
function levelUnlocked(journey: Journey, p: Progress, index: number): boolean {
  const level = journey.levels[index];
  const gates = level.requiresLevels ?? (index > 0 ? [journey.levels[index - 1].id] : []);
  return gates.every((id) => levelPassed(p, id));
}

function computeLevel(journey: Journey, p: Progress, index: number): LevelState {
  const level: Level = journey.levels[index];
  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const unlocked = levelUnlocked(journey, p, index);
  const isDone = (id: string) => id in p.completed;
  const visible = (id: string) => {
    const m = byId.get(id);
    return m !== undefined && isShown(m) && matchesAudience(m.audience, p.profile);
  };
  // A mission that is not shown to this leader cannot block the ones that require it.
  const requiresDone = (id: string) => (byId.get(id)?.requires ?? []).every((r) => isDone(r) || !visible(r));

  // Lessons run in fixed order: each one needs the previous visible lesson to be done.
  let previousDone = true;
  const missions = level.missionIds.filter(visible).map((id) => {
    const status: MissionStatus = isDone(id) ? 'done' : unlocked && previousDone && requiresDone(id) ? 'available' : 'locked';
    previousDone = isDone(id);
    return { id, status };
  });

  const lessonsDone = missions.every((m) => m.status === 'done');
  const test = level.finalTest.missionIds.filter(visible).map((id) => {
    const status: MissionStatus = isDone(id) ? 'done' : unlocked && lessonsDone && requiresDone(id) ? 'available' : 'locked';
    return { id, status };
  });

  const status: LevelStatus = !unlocked ? 'locked' : levelPassed(p, level.id) ? 'passed' : lessonsDone ? 'test' : 'open';
  return { id: level.id, status, missions, test };
}

export function journeyState(journey: Journey, progress: Progress): JourneyState {
  const levels = journey.levels.map((_, i) => computeLevel(journey, progress, i));
  const next = levels.flatMap((lv) => [...lv.missions, ...lv.test]).find((m) => m.status === 'available')?.id ?? null;
  return { levels, next };
}

/** Status of one mission. 'unknown' means it does not exist or is not placed in any level. */
export function missionStatus(journey: Journey, progress: Progress, missionId: string): MissionStatus {
  const mission = journey.missions.find((m) => m.id === missionId);
  if (!mission) return 'unknown';
  const index = journey.levels.findIndex((l) => l.missionIds.includes(missionId) || l.finalTest.missionIds.includes(missionId));
  if (index < 0) return 'unknown';
  if (!isShown(mission) || !matchesAudience(mission.audience, progress.profile)) return 'hidden';
  const level = computeLevel(journey, progress, index);
  return [...level.missions, ...level.test].find((m) => m.id === missionId)!.status;
}
