// When a leader has finished the whole journey (#140). Pure, so it can be unit tested.
import type { JourneyState } from '../../../engine/unlock';

/** True when the journey has levels and every one of them is passed. */
export const isJourneyComplete = (state: JourneyState): boolean =>
  state.levels.length > 0 && state.levels.every((level) => level.status === 'passed');
