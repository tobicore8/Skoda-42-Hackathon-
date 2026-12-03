// Pure React + GPU CSS motion hooks and micro-interaction utilities for the HR Operations Cockpit.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Tracks the user's OS/browser prefers-reduced-motion setting reactively. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(readReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(REDUCED_MOTION_QUERY);
    setReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  return reduced;
}

export interface SpotlightBinding<T extends HTMLElement> {
  ref: RefObject<T | null>;
  onPointerMove: (event: PointerEvent<T>) => void;
  onPointerLeave: () => void;
}

/**
 * Updates --spot-x, --spot-y, and --spot-opacity directly on the DOM node via rAF
 * for a zero-rerender radial emerald hover sheen.
 */
export function useSpotlight<T extends HTMLElement>(): SpotlightBinding<T> {
  const ref = useRef<T | null>(null);
  const rafRef = useRef<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => () => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
    }
  }, []);

  const onPointerMove = useCallback((event: PointerEvent<T>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!ref.current) return;
      ref.current.style.setProperty('--spot-x', `${Math.round(x)}px`);
      ref.current.style.setProperty('--spot-y', `${Math.round(y)}px`);
      ref.current.style.setProperty('--spot-opacity', '1');
    });
  }, [reducedMotion]);

  const onPointerLeave = useCallback(() => {
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ref.current) {
      ref.current.style.setProperty('--spot-opacity', '0');
    }
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}

/** Smooth cubic ease-out integer count-up; returns target immediately under reduced motion. */
export function useCountUp(target: number, durationMs = 420): number {
  const reducedMotion = usePrefersReducedMotion();
  const [value, setValue] = useState<number>(target);
  const currentRef = useRef<number>(target);
  const initializedRef = useRef<boolean>(false);

  useEffect(() => {
    if (reducedMotion || durationMs <= 0 || typeof requestAnimationFrame !== 'function') {
      currentRef.current = target;
      setValue(target);
      initializedRef.current = true;
      return;
    }

    const from = initializedRef.current ? currentRef.current : 0;
    initializedRef.current = true;
    if (from === target) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (target - from) * eased);
      currentRef.current = next;
      setValue(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs, reducedMotion]);

  return reducedMotion ? target : value;
}

const BURST_COLORS = ['#0E3A2F', '#145344', '#31694B', '#78FAAE'];
const PARTICLE_COUNT = 8;
const BURST_DURATION_MS = 420;

/**
 * Triggers a crisp, zero-CLS 8-particle emerald burst anchored to an action element.
 * Respects prefers-reduced-motion and cleans up its fixed overlay automatically.
 */
export function triggerParticleBurst(originEl: HTMLElement | null, reducedMotion?: boolean): void {
  if (!originEl || typeof document === 'undefined') return;
  const shouldSkip = reducedMotion ?? readReducedMotion();
  if (shouldSkip) return;

  const rect = originEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const layer = document.createElement('div');
  layer.className = 'hr-burst-layer';
  layer.setAttribute('aria-hidden', 'true');

  const animations: Animation[] = [];

  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const dot = document.createElement('span');
    dot.className = 'hr-burst-dot';
    const size = i % 2 === 0 ? 5 : 4;
    const angle = (Math.PI * 2 * i) / PARTICLE_COUNT + (i % 2 === 0 ? 0.14 : -0.1);
    const distance = 24 + (i % 3) * 8;
    const dx = Math.round(Math.cos(angle) * distance);
    const dy = Math.round(Math.sin(angle) * distance);

    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${Math.round(cx - size / 2)}px`;
    dot.style.top = `${Math.round(cy - size / 2)}px`;
    dot.style.backgroundColor = BURST_COLORS[i % BURST_COLORS.length];

    layer.appendChild(dot);

    if (typeof dot.animate === 'function') {
      const anim = dot.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 0.95 },
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.35)`, opacity: 0 },
        ],
        {
          duration: BURST_DURATION_MS,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        },
      );
      animations.push(anim);
    }
  }

  document.body.appendChild(layer);

  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    layer.remove();
  };

  if (animations.length > 0 && 'finished' in animations[0]) {
    Promise.allSettled(animations.map((a) => a.finished)).then(cleanup);
  }
  window.setTimeout(cleanup, BURST_DURATION_MS + 80);
}

/** Returns a CSS custom property delay (40ms steps, capped at 12) for staggered entrances. */
export function staggerStyle(index: number): CSSProperties {
  const clamped = Math.max(0, Math.min(index, 12));
  return { '--hr-stagger': `${clamped * 40}ms` } as CSSProperties;
}
