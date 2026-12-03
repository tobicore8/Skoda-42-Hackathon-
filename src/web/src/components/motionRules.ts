// Pure helpers for the motion layer, kept apart from React so they can be unit tested.

export type ViewDirection = 'forward' | 'back' | 'fade';

/** Deeper views slide in from the right, shallower ones from the left, the first view fades in. */
export function viewDirection(previousDepth: number | null, depth: number): ViewDirection {
  if (previousDepth === null || previousDepth === depth) return 'fade';
  return depth > previousDepth ? 'forward' : 'back';
}

/**
 * Class for a shake that replays on every trigger. Two identical animations alternate,
 * because re-adding the same animation name does not restart it.
 */
export const shakeClass = (count: number): string => (count === 0 ? '' : count % 2 ? 'shake-a' : 'shake-b');
