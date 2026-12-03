// Recording a finished mission. XP, streak and badges are added on top by applyCompletion in rules.ts.
import type { Completion, Progress } from '../shared/types';

export interface CompletionResult { seconds: number; score?: number; rating?: 1 | -1 }

/** Returns new progress with the mission's result stored. A repeat replaces the earlier result. */
export function recordCompletion(progress: Progress, missionId: string, result: CompletionResult, now = new Date()): Progress {
  const completion: Completion = { at: now.toISOString(), seconds: result.seconds };
  if (result.score !== undefined) completion.score = result.score;
  if (result.rating !== undefined) completion.rating = result.rating;
  return { ...progress, completed: { ...progress.completed, [missionId]: completion } };
}
