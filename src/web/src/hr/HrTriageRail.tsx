// Actionable "Needs Attention" triage rail for leaders needing a supportive nudge.
import { useState } from 'react';
import { useT } from '../i18n';
import { staggerStyle } from './hrMotion';
import { formatHrDate, getInitials, unitLabel, type HrTriageRailProps } from './hrTypes';

const TRIAGE_PREVIEW = 5;

export function HrTriageRail({
  leaders,
  stuckDays,
  remindedIds,
  onRemind,
  onSelectLeader,
  canOpenDetail,
}: HrTriageRailProps) {
  const { t, locale } = useT();

  const [showAll, setShowAll] = useState(false);
  const hasStuck = leaders.length > 0;
  const visible = showAll ? leaders : leaders.slice(0, TRIAGE_PREVIEW);

  return (
    <section
      id="hr-section-attention"
      className="hr-card hr-triage-card hr-stagger"
      aria-labelledby="hr-stuck-title"
      style={{ ...staggerStyle(0), scrollMarginTop: '84px' }}
    >
      <div className="hr-triage-head">
        <div>
          <h2 id="hr-stuck-title" className="hr-card-title">
            {t('hr.stuck')}
          </h2>
          <p className="hr-card-desc">
            {t('hr.stuckHint')} {stuckDays} {t('hr.days')}.
          </p>
        </div>

        <span
          className={`hr-status-pill ${hasStuck ? 'is-stuck' : 'is-finished'}`}
          aria-label={`${leaders.length} ${t('hr.kpiStuck')}`}
        >
          <span className="hr-status-dot" aria-hidden="true" />
          <span
            style={{
              fontFamily: 'var(--hr-font-mono)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {leaders.length}
          </span>
        </span>
      </div>

      {!hasStuck ? (
        <div className="hr-empty-calm" role="status">
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          >
            <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M6.5 10.2L8.9 12.6L13.6 7.6"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{t('hr.nobodyStuck')}</span>
        </div>
      ) : (
        <>
        <ul className="hr-triage-list">
          {visible.map((leader) => {
            const isReminded = remindedIds.has(leader.id);
            const lastActiveLabel = formatHrDate(leader.lastActive, locale, t('hr.never'));

            return (
              <li key={leader.id} className="hr-triage-row">
                <div className="hr-triage-person">
                  <span className="hr-avatar hr-avatar-warn" aria-hidden="true">
                    {getInitials(leader.displayName)}
                  </span>

                  <div className="hr-triage-info">
                    {canOpenDetail && onSelectLeader ? (
                      <button
                        type="button"
                        className="hr-name-link"
                        onClick={() => onSelectLeader(leader.id)}
                      >
                        {leader.displayName}
                      </button>
                    ) : (
                      <strong
                        style={{
                          fontSize: 'var(--hr-text-body)',
                          fontWeight: 600,
                          color: 'var(--hr-ink)',
                        }}
                      >
                        {leader.displayName}
                      </strong>
                    )}

                    <div className="hr-triage-meta">
                      {leader.unit && <span className="hr-unit-chip">{unitLabel(leader.unit, t('hr.unit'))}</span>}
                      <span>
                        {t('hr.lastActive')}:{' '}
                        <span className="hr-mono-date">{lastActiveLabel}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {isReminded ? (
                  <span
                    className="hr-status-pill is-reminded"
                    role="status"
                    title={t('hr.reminded')}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3.2 8.4L6.4 11.6L12.8 4.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{t('hr.remindedShort')}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="hr-btn-primary hr-btn-compact"
                    onClick={(event) => onRemind(leader.id, event.currentTarget)}
                  >
                    {t('hr.remind')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {leaders.length > TRIAGE_PREVIEW && (
          <button
            type="button"
            className="hr-btn-ghost"
            aria-expanded={showAll}
            onClick={() => setShowAll((open) => !open)}
            style={{ marginTop: '12px' }}
          >
            {showAll ? t('hr.showFewer') : `${t('hr.showAll')} (${leaders.length})`}
          </button>
        )}
        </>
      )}
    </section>
  );
}
