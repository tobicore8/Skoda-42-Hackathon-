// Small building blocks of the motion layer. Styles live in theme.css ("Motion layer").
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '../i18n';
import { shakeClass, viewDirection } from './motionRules';

/** Wraps a view so it slides in the direction of navigation. Change `id` to animate a new view. */
export function View({ id, depth, children }: { id: string; depth: number; children: ReactNode }) {
  const previous = useRef<number | null>(null);
  const shown = useRef<string | null>(null);
  const direction = useRef(viewDirection(null, depth));
  if (shown.current !== id) {
    direction.current = viewDirection(previous.current, depth);
    shown.current = id;
    previous.current = depth;
  }
  return <div key={id} className={`view view-${direction.current}`}>{children}</div>;
}

/** Returns a class to put on a field or form, and a function that plays the shake again. */
export function useShake(): [string, () => void, () => void] {
  const [count, setCount] = useState(0);
  const shake = useCallback(() => setCount((n) => n + 1), []);
  const reset = useCallback(() => setCount(0), []);
  return [shakeClass(count), shake, reset];
}

export function SuccessCheck({ children }: { children: ReactNode }) {
  return (
    <span className="success-check">
      <span className="success-check-icon" aria-hidden="true"><span>{'✓'}</span></span>
      <span>{children}</span>
    </span>
  );
}

/** Indeterminate progress bar for saving and short waits. */
export function LoadingBar({ label }: { label?: string }) {
  const { t } = useT();
  return (
    <span className="loading-bar" role="progressbar" aria-label={label ?? t('motion.loading')}>
      <span />
    </span>
  );
}

/** Placeholder layout while content loads: a title, a few lines and optional cards. */
export function Skeleton({ lines = 2, cards = 0 }: { lines?: number; cards?: number }) {
  const { t } = useT();
  return (
    <div className="skeleton" role="status" aria-label={t('motion.loading')}>
      <span className="skeleton-block title" />
      {Array.from({ length: lines }, (_, i) => <span key={i} className={`skeleton-block${i === lines - 1 ? ' short' : ''}`} />)}
      {cards > 0 && (
        <div className="skeleton-grid">
          {Array.from({ length: cards }, (_, i) => <span key={i} className="skeleton-block card" />)}
        </div>
      )}
    </div>
  );
}

export function Typing({ label }: { label: string }) {
  return (
    <p className="typing" role="status">
      <span className="typing-dots" aria-hidden="true"><span /><span /><span /></span>
      {label}
    </p>
  );
}

const TOAST_MS = 2600;
const LEAVE_MS = 200;

/** Short confirmation at the bottom of the screen. Announced to screen readers, disappears by itself. */
export function Toast({ message, onDone }: { message: ReactNode; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const leave = setTimeout(() => setLeaving(true), TOAST_MS);
    const done = setTimeout(onDone, TOAST_MS + LEAVE_MS);
    return () => { clearTimeout(leave); clearTimeout(done); };
  }, [onDone]);
  return (
    <div className={`toast${leaving ? ' leaving' : ''}`} role="status">
      <span className="success-check-icon" aria-hidden="true"><span>{'✓'}</span></span>
      <span>{message}</span>
    </div>
  );
}
