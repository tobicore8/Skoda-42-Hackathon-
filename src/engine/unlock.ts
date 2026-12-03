// Unlock rules for a journey. Pure functions, used by the server (to reject locked completions)
// and by the web app (to draw the path). Missions whose audience does not match the profile are left out.
import type { Journey, Level, Mission, Progress } from '../shared/types';
import { matchesAudience } from './audience';

/** Leaders never see hidden missions or drafts (status missing = published). */
export const isShown = (m: Mission) => !m.hidden && m.status !== 'draft';

/** Ids from a list that exist in the journey and are shown to leaders. */
export const shownIds = (journey: Journey, ids: string[]): string[] =>
  ids.filter((id) => {
    const m = journey.missions.find((x) => x.id === id);
    return m !== undefined && isShown(m);
  });

/** Ids from a list that this leader sees: shown to leaders and matching the profile (personalization, #19). */
export const visibleIds = (journey: Journey, ids: string[], profile: Progress['profile']): string[] =>
  shownIds(journey, ids).filter((id) => matchesAudience(journey.missions.find((m) => m.id === id)!.audience, profile));

/**
 * Lessons to look at again after a failed test: the ones on the same topic as the test missions. All lessons when none match.
 * With a profile, only the missions this leader sees count.
 */
export function reviewLessons(journey: Journey, level: Level, profile?: Progress['profile']): string[] {
  const ids = (list: string[]) => (profile ? visibleIds(journey, list, profile) : shownIds(journey, list));
  const topicOf = (id: string) => journey.missions.find((m) => m.id === id)?.topic;
  const testTopics = new Set(ids(level.finalTest.missionIds).map(topicOf));
  const lessons = ids(level.missionIds);
  const matching = lessons.filter((id) => testTopics.has(topicOf(id)));
  return matching.length ? matching : lessons;
}

/**
 * The journey as a leader sees it: hidden missions and drafts removed everywhere, so their content never leaves the server.
 * A level's lists may end up empty, so the result does not always pass JourneySchema (min 1); do not re-validate it.
 * Known limitation (#120): published quizzes keep `correct`, because the browser scores them.
 */
export function leaderView(journey: Journey): Journey {
  const shown = new Set(journey.missions.filter(isShown).map((m) => m.id));
  const keep = (ids: string[]) => ids.filter((id) => shown.has(id));
  return {
    ...journey,
    // Requirements on hidden missions never block (see computeLevel), so dropping them changes no unlock state.
    missions: journey.missions.filter((m) => shown.has(m.id)).map((m) => (m.requires ? { ...m, requires: keep(m.requires) } : m)),
    levels: journey.levels.map((l) => ({
      ...l, missionIds: keep(l.missionIds), finalTest: { ...l.finalTest, missionIds: keep(l.finalTest.missionIds) },
    })),
  };
}

const PROFILES: Progress['profile'][] = (['first', 'experienced'] as const).flatMap((experience) =>
  (['office', 'production'] as const).map((environment) => ({ experience, environment })));

/**
 * Ids of levels whose final test has no visible mission for some profile the journey is meant for. Such a level
 * can never be passed by those leaders, so it blocks all later levels.
 */
export function levelsWithoutTest(journey: Journey): string[] {
  const profiles = PROFILES.filter((p) => matchesAudience(journey.audience, p));
  return journey.levels.filter((l) => profiles.some((p) => visibleIds(journey, l.finalTest.missionIds, p).length === 0)).map((l) => l.id);
}

export type MissionStatus = 'unknown' | 'hidden' | 'locked' | 'available' | 'done';
/** open = lessons to do, test = lessons done and the final test waits, passed = final test passed. */
export type LevelStatus = 'locked' | 'open' | 'test' | 'passed';

export interface LevelState {
  id: string;
  status: LevelStatus;
  missions: { id: string; status: MissionStatus }[];
  test: { id: string; status: MissionStatus }[];
  /** After a failed test with onFail 'review': the lessons to go through first. Empty otherwise. */
  review: string[];
}
export interface JourneyState { levels: LevelState[]; next: string | null }
export interface UnlockOptions { unlockAll?: boolean }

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

function computeLevel(journey: Journey, p: Progress, index: number, options: UnlockOptions = {}): LevelState {
  const level: Level = journey.levels[index];
  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const unlocked = options.unlockAll === true || levelUnlocked(journey, p, index);
  const isDone = (id: string) => id in p.completed;
  const visible = (id: string) => {
    const m = byId.get(id);
    return m !== undefined && isShown(m) && (options.unlockAll === true || matchesAudience(m.audience, p.profile));
  };
  // A mission that is not shown to this leader cannot block the ones that require it.
  const requiresDone = (id: string) => (byId.get(id)?.requires ?? []).every((r) => isDone(r) || !visible(r));

  // Lessons run in fixed order: each one needs the previous visible lesson to be done.
  let previousDone = true;
  const missions = level.missionIds.filter(visible).map((id) => {
    const status: MissionStatus = isDone(id) ? 'done' : unlocked && (options.unlockAll === true || previousDone && requiresDone(id)) ? 'available' : 'locked';
    previousDone = isDone(id);
    return { id, status };
  });

  const lessonsDone = missions.every((m) => m.status === 'done');
  const test = level.finalTest.missionIds.filter(visible).map((id) => {
    const status: MissionStatus = isDone(id) ? 'done' : unlocked && (options.unlockAll === true || lessonsDone && requiresDone(id)) ? 'available' : 'locked';
    return { id, status };
  });

  const status: LevelStatus = !unlocked ? 'locked' : levelPassed(p, level.id) ? 'passed' : lessonsDone ? 'test' : 'open';
  const failed = p.levelResults[level.id]?.passed === false && level.finalTest.onFail === 'review';
  return { id: level.id, status, missions, test, review: failed ? reviewLessons(journey, level, options.unlockAll ? undefined : p.profile) : [] };
}

export function journeyState(journey: Journey, progress: Progress, options: UnlockOptions = {}): JourneyState {
  const levels = journey.levels.map((_, i) => computeLevel(journey, progress, i, options));
  const next = levels.flatMap((lv) => [...lv.missions, ...lv.test]).find((m) => m.status === 'available')?.id ?? null;
  return { levels, next };
}

/** Status of one mission. 'unknown' means it does not exist or is not placed in any level. */
export function missionStatus(journey: Journey, progress: Progress, missionId: string, options: UnlockOptions = {}): MissionStatus {
  const mission = journey.missions.find((m) => m.id === missionId);
  if (!mission) return 'unknown';
  const index = journey.levels.findIndex((l) => l.missionIds.includes(missionId) || l.finalTest.missionIds.includes(missionId));
  if (index < 0) return 'unknown';
  if (!isShown(mission) || (options.unlockAll !== true && !matchesAudience(mission.audience, progress.profile))) return 'hidden';
  const level = computeLevel(journey, progress, index, options);
  return [...level.missions, ...level.test].find((m) => m.id === missionId)!.status;
}
