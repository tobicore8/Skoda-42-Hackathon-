// Refetches live data on tab focus/visibility and optionally on an interval while visible (#156).
import { useEffect, useRef } from 'react';

export interface LiveRefreshTarget {
  addWindowListener: (event: 'focus', fn: () => void) => void;
  removeWindowListener: (event: 'focus', fn: () => void) => void;
  addDocListener: (event: 'visibilitychange', fn: () => void) => void;
  removeDocListener: (event: 'visibilitychange', fn: () => void) => void;
  isVisible: () => boolean;
  now: () => number;
  setTimer: (fn: () => void, ms: number) => number;
  clearTimer: (id: number) => void;
}

const browserTarget = (): LiveRefreshTarget => ({
  addWindowListener: (e, fn) => window.addEventListener(e, fn),
  removeWindowListener: (e, fn) => window.removeEventListener(e, fn),
  addDocListener: (e, fn) => document.addEventListener(e, fn),
  removeDocListener: (e, fn) => document.removeEventListener(e, fn),
  isVisible: () => document.visibilityState === 'visible',
  now: () => Date.now(),
  setTimer: (fn, ms) => window.setInterval(fn, ms),
  clearTimer: (id) => window.clearInterval(id),
});

/** Subscribes to tab focus, visibility return and an optional visible-only interval. Returns a cleanup function. */
export function startLiveRefresh(
  onRefresh: () => void,
  options: { intervalMs?: number; minGapMs?: number; target?: LiveRefreshTarget } = {},
): () => void {
  const { intervalMs, minGapMs = 1000, target = browserTarget() } = options;
  let lastTrigger = -Infinity;

  const trigger = () => {
    if (!target.isVisible()) return;
    const now = target.now();
    if (now - lastTrigger < minGapMs) return;
    lastTrigger = now;
    onRefresh();
  };

  const onVisibility = () => { if (target.isVisible()) trigger(); };
  target.addWindowListener('focus', trigger);
  target.addDocListener('visibilitychange', onVisibility);
  const timer = intervalMs ? target.setTimer(trigger, intervalMs) : null;

  return () => {
    target.removeWindowListener('focus', trigger);
    target.removeDocListener('visibilitychange', onVisibility);
    if (timer !== null) target.clearTimer(timer);
  };
}

export function useLiveRefresh(
  onRefresh: () => void,
  options: { intervalMs?: number; enabled?: boolean } = {},
): void {
  const { intervalMs, enabled = true } = options;
  const ref = useRef(onRefresh);
  ref.current = onRefresh;

  useEffect(() => {
    if (!enabled) return;
    return startLiveRefresh(() => ref.current(), { intervalMs });
  }, [enabled, intervalMs]);
}
