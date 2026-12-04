import { describe, expect, it, vi } from 'vitest';
import { startLiveRefresh, type LiveRefreshTarget } from './useLiveRefresh';

function fakeTarget() {
  let visible = true;
  let time = 10_000;
  let focusFn: (() => void) | null = null;
  let visFn: (() => void) | null = null;
  let tickFn: (() => void) | null = null;
  const cleared: unknown[] = [];

  const target: LiveRefreshTarget = {
    addWindowListener: (_e, fn) => { focusFn = fn; },
    removeWindowListener: () => { focusFn = null; },
    addDocListener: (_e, fn) => { visFn = fn; },
    removeDocListener: () => { visFn = null; },
    isVisible: () => visible,
    now: () => time,
    setTimer: (fn) => { tickFn = fn; return 42; },
    clearTimer: (id) => { cleared.push(id); tickFn = null; },
  };

  return {
    target,
    setVisible: (v: boolean) => { visible = v; },
    advance: (ms: number) => { time += ms; },
    fireFocus: () => focusFn?.(),
    fireVisibility: () => visFn?.(),
    fireTick: () => tickFn?.(),
    cleared,
  };
}

describe('startLiveRefresh (#156)', () => {
  it('refreshes on interval only while the tab is visible', () => {
    const env = fakeTarget();
    const refresh = vi.fn();
    const stop = startLiveRefresh(refresh, { intervalMs: 10_000, target: env.target });

    env.fireTick();
    expect(refresh).toHaveBeenCalledTimes(1);

    env.setVisible(false);
    env.advance(10_000);
    env.fireTick();
    expect(refresh).toHaveBeenCalledTimes(1);

    env.setVisible(true);
    env.advance(10_000);
    env.fireVisibility();
    expect(refresh).toHaveBeenCalledTimes(2);

    stop();
    expect(env.cleared).toEqual([42]);
  });

  it('deduplicates simultaneous focus and visibilitychange events', () => {
    const env = fakeTarget();
    const refresh = vi.fn();
    const stop = startLiveRefresh(refresh, { target: env.target });

    env.fireFocus();
    env.fireVisibility();
    expect(refresh).toHaveBeenCalledTimes(1);

    env.advance(1500);
    env.fireFocus();
    expect(refresh).toHaveBeenCalledTimes(2);
    stop();
  });
});
