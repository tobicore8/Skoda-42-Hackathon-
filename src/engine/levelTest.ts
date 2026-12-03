// Level final test: scoring, pass or fail, and what happens after a fail. Pure functions.
import type { Journey, Progress } from '../shared/types';
import { awardBadges } from './rules';
import { reviewLessons, shownIds, visibleIds, type UnlockOptions } from './unlock';

export { reviewLessons };

export interface LevelTestResult { levelId: string; score: number; passed: boolean; attempts: number }

/**
 * Call after a mission was completed. When it was the last mission of a level test, scores the test
 * (average of the mission scores, a mission without score counts as 1), stores the result in levelResults and:
 * - passed: awards badges, the next level opens through the normal unlock rules
 * - failed: clears the test missions so the test can be taken again; with onFail 'review' the lessons to review
 *   are cleared as well, so the leader goes through them first
 * Returns the result, or null when this completion did not finish a test.
 */
export function applyLevelTest(progress: Progress, journey: Journey, missionId: string, options: UnlockOptions = {}): { progress: Progress; result: LevelTestResult | null } {
  const level = journey.levels.find((l) => l.finalTest.missionIds.includes(missionId));
  if (!level || progress.levelResults[level.id]?.passed) return { progress, result: null };
  // Only the test missions this leader sees count (personalization, #19).
  const tests = options.unlockAll
    ? shownIds(journey, level.finalTest.missionIds)
    : visibleIds(journey, level.finalTest.missionIds, progress.profile);
  if (!tests.length) return { progress, result: null };
  if (!tests.every((id) => id in progress.completed)) return { progress, result: null };

  const score = Math.round((tests.reduce((sum, id) => sum + (progress.completed[id].score ?? 1), 0) / tests.length) * 100) / 100;
  const passed = score >= level.finalTest.passScore;
  const attempts = (progress.levelResults[level.id]?.attempts ?? 0) + 1;
  const result = { levelId: level.id, score, passed, attempts };
  const levelResults = { ...progress.levelResults, [level.id]: { score, passed, attempts } };

  if (passed) return { progress: awardBadges({ ...progress, levelResults }, journey), result };

  const clear = new Set([
    ...tests,
    ...(level.finalTest.onFail === 'review' ? reviewLessons(journey, level, options.unlockAll ? undefined : progress.profile) : []),
  ]);
  const completed = Object.fromEntries(Object.entries(progress.completed).filter(([id]) => !clear.has(id)));
  return { progress: { ...progress, completed, levelResults }, result };
}
