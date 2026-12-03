// Contextual slide-over leader detail drawer for the HR Operations Cockpit.
// Preserves cohort scroll position, isolates single-leader data, and embeds ProfileForm.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useT, type MessageKey } from '../i18n';
import {
  formatHrDate,
  getInitials,
  getLeaderStatus,
  type HrLeaderDrawerProps,
  type LeaderStatus,
  unitLabel,
} from './hrTypes';
import { ProfileForm } from './ProfileForm';

const STATUS_META: Record<LeaderStatus, { className: string; label: MessageKey }> = {
  stuck: { className: 'is-stuck', label: 'hr.statusStuck' },
  finished: { className: 'is-finished', label: 'hr.statusFinished' },
  active: { className: 'is-active', label: 'hr.statusActive' },
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function HrLeaderDrawer({
  leader,
  summary = null,
  open,
  loading = false,
  reminded = false,
  onClose,
  onSaveProfile,
  onRemind,
}: HrLeaderDrawerProps) {
  const { t, l10n, locale } = useT();
  const drawerRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  // Lock body scroll without layout shift while drawer is open.
  useEffect(() => {
    if (!open || typeof document === 'undefined' || typeof window === 'undefined') return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [open]);

  // Capture trigger focus on open, focus close control, and restore focus on close.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (open && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
      closeBtnRef.current?.focus({ preventScroll: true });
    } else if (!open && wasOpenRef.current) {
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        prev.focus({ preventScroll: true });
      }
    }
    wasOpenRef.current = open;
  }, [open]);

  // Handle Escape to close and trap keyboard Tab navigation within the open dialog.
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = drawerRef.current;
      if (!root) return;
      const focusable = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
        .filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const displayName = leader?.displayName ?? summary?.displayName ?? t('hr.loading');
  const displayUnit = leader?.unit ?? summary?.unit ?? null;
  const leaderId = leader?.id ?? summary?.id ?? null;
  const status = summary ? getLeaderStatus(summary) : null;
  const statusMeta = status ? STATUS_META[status] : null;
  const showSkeleton = loading && !leader;

  const content = (
    <div
      className={`hr-drawer-portal${open ? ' is-open' : ''}`}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="hr-drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hr-detail-title"
        className="hr-drawer"
      >
        <header className="hr-drawer-header">
          <div className="hr-drawer-identity">
            <span
              className={`hr-avatar${status === 'stuck' ? ' hr-avatar-warn' : ''}`}
              aria-hidden="true"
            >
              {leader || summary ? getInitials(displayName) : '··'}
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 id="hr-detail-title" className="hr-drawer-title">
                {displayName}
              </h2>
              {(displayUnit || statusMeta) && (
                <div
                  className="hr-drawer-sub"
                  style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}
                >
                  {displayUnit && <span className="hr-unit-chip">{unitLabel(displayUnit, t('hr.unit'))}</span>}
                  {statusMeta && (
                    <span className={`hr-status-pill ${statusMeta.className}`}>
                      <span className="hr-status-dot" aria-hidden="true" />
                      <span>{t(statusMeta.label)}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {summary?.stuck && onRemind && leaderId && (
              reminded ? (
                <span className="hr-status-pill is-reminded" role="status" title={t('hr.reminded')}>
                  <span className="hr-status-dot" aria-hidden="true" />
                  <span>{t('hr.remindedShort')}</span>
                </span>
              ) : (
                <button
                  type="button"
                  className="hr-btn-primary hr-btn-compact"
                  onClick={(e) => onRemind(leaderId, e.currentTarget)}
                >
                  {t('hr.remind')}
                </button>
              )
            )}
            <button
              ref={closeBtnRef}
              type="button"
              className="hr-drawer-close"
              onClick={onClose}
              aria-label={t('hr.closeDrawer')}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </header>

        <div className="hr-drawer-body" aria-busy={showSkeleton || undefined}>
          <div className="hr-drawer-summary">
            <p className="hr-muted-note" style={{ fontSize: 'var(--hr-text-meta)' }}>
              {t('hr.detailNote')}
            </p>
            {summary && (
              <div className="hr-drawer-stats" aria-label={t('hr.profileSummary')}>
                <span className="hr-mono-date">
                  {t('hr.progress')}: <strong>{summary.completed} / {summary.total}</strong>
                </span>
                <span className="hr-mono-date">
                  {t('hr.lastActive')}: {formatHrDate(summary.lastActive, locale, t('hr.never'))}
                </span>
              </div>
            )}
          </div>

          {showSkeleton && (
            <div className="hr-drawer-section" aria-hidden="true">
              <span className="hr-skeleton-bar" style={{ width: '160px', height: '16px' }} />
              <span className="hr-skeleton-bar" style={{ width: '85%' }} />
              <div className="hr-radio-grid" style={{ marginTop: '8px' }}>
                <span className="hr-skeleton-bar" style={{ width: '100%', height: '44px', borderRadius: 'var(--radius-field)' }} />
                <span className="hr-skeleton-bar" style={{ width: '100%', height: '44px', borderRadius: 'var(--radius-field)' }} />
              </div>
              <div className="hr-radio-grid" style={{ marginTop: '4px' }}>
                <span className="hr-skeleton-bar" style={{ width: '100%', height: '44px', borderRadius: 'var(--radius-field)' }} />
                <span className="hr-skeleton-bar" style={{ width: '100%', height: '44px', borderRadius: 'var(--radius-field)' }} />
              </div>
              <span className="hr-skeleton-bar" style={{ width: '140px', height: '16px', marginTop: '16px' }} />
              <span className="hr-skeleton-bar" style={{ width: '100%', height: '32px', borderRadius: 'var(--radius-field)' }} />
              <span className="hr-skeleton-bar" style={{ width: '100%', height: '32px', borderRadius: 'var(--radius-field)' }} />
            </div>
          )}

          {leader && (
            <>
              <section className="hr-drawer-section">
                <ProfileForm key={leader.id} initial={leader.profile} onSave={onSaveProfile} />
              </section>

              <section className="hr-drawer-section" aria-labelledby="hr-drawer-levels-title">
                <h3 id="hr-drawer-levels-title" className="hr-drawer-section-title">
                  {t('hr.levels')}
                </h3>
                {leader.levels.length === 0 ? (
                  <p className="hr-muted-note">{t('hr.none')}</p>
                ) : (
                  <ul className="hr-drawer-list">
                    {leader.levels.map((level) => (
                      <li key={level.id}>
                        <span className="hr-drawer-item-title">{l10n(level.title)}</span>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <span className={`hr-status-pill ${level.passed ? 'is-finished' : 'is-active'}`}>
                            <span className="hr-status-dot" aria-hidden="true" />
                            <span>{level.passed ? t('hr.passed') : t('hr.notPassed')}</span>
                          </span>
                          <span className="hr-drawer-item-meta">
                            {level.score !== null && `${Math.round(level.score * 100)} % · `}
                            {t('hr.attempts')}: {level.attempts}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="hr-drawer-section" aria-labelledby="hr-drawer-completed-title">
                <h3 id="hr-drawer-completed-title" className="hr-drawer-section-title">
                  {t('hr.completed')}
                </h3>
                {leader.completed.length === 0 ? (
                  <p className="hr-muted-note">{t('hr.none')}</p>
                ) : (
                  <ul className="hr-drawer-list">
                    {leader.completed.map((mission) => {
                      const mins = t('topics.minutes').replace('{minutes}', String(Math.round(mission.seconds / 60)));
                      return (
                        <li key={mission.id}>
                          <span className="hr-drawer-item-title">{l10n(mission.title)}</span>
                          <span className="hr-drawer-item-meta">
                            {formatHrDate(mission.at, locale, t('hr.never'))}
                            {' · '}
                            {mins}
                            {mission.score !== undefined && ` · ${Math.round(mission.score * 100)} %`}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}
