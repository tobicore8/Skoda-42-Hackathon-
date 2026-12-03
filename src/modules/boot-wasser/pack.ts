// Adapter between a journey's scenario mission ({ packId, role, chapterId }) and the game (#15).
// A mission takes at most 5 minutes, so a chapter is played in parts of at most 3 scenarios:
// chapterId 'chapter-1' is the first part, 'chapter-2' the second, and so on.
import { buildChapter } from './engine';
import type { Locale } from './i18n';
import { findPart, PACK_ID } from './parts';
import { CHAPTERS, getScenario } from './scenarios';
import type { Chapter, GameState } from './types';
import { METRIC_KEYS } from './types';

/** The playable part for a mission. Throws for an unknown role or part. */
export function missionChapter(role: string, chapterId: string, locale: Locale, pack = PACK_ID): Chapter {
  const part = findPart(pack, role, chapterId);
  const def = part && CHAPTERS.find((c) => c.id === part.chapterId);
  if (!part || !def) throw new Error(`Unknown scenario part '${pack}/${role}/${chapterId}'`);
  const byId = Object.fromEntries(part.scenarios.map((id) => [id, getScenario(id, locale, def.environment)]));
  return buildChapter({ ...def, id: `${def.id}:${chapterId}`, scenarios: part.scenarios, floating: [] }, byId);
}

/**
 * Mission score from the end of the game. A boat that stayed afloat scores 0.5 to 1 by the average of
 * Team, Standing and Result; a capsized boat scores 0.25, so retrying pays off but nothing blocks the journey.
 */
export function scoreFor(state: GameState): number {
  if (state.capsized) return 0.25;
  const average = METRIC_KEYS.reduce((sum, k) => sum + state.metrics[k], 0) / METRIC_KEYS.length;
  return Math.round((0.5 + average / 20) * 100) / 100;
}

export { findPart, PACK_ID, partsOf, ROLES } from './parts';
