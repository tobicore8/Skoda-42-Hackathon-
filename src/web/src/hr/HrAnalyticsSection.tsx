// Analytics section: level completion bars with hover/focus popovers, ranked quiz questions,
// and 3-column equal-height content quality cards (zero card-in-card nesting, zero float: right).
import { useT } from '../i18n';
import { staggerStyle } from './hrMotion';
import type { HrAnalyticsSectionProps } from './hrTypes';

interface QualityItem {
  id: string;
  title: string;
  value: string;
  tooltip?: string;
}

interface QualityCardProps {
  title: string;
  subtitle?: string;
  items: QualityItem[];
  tone: 'alert' | 'warn';
  emptyLabel: string;
}

function QualityCard({ title, subtitle, items, tone, emptyLabel }: QualityCardProps) {
  return (
    <article className="hr-quality-card">
      <div className="hr-level-head">
        <h3 className="hr-card-title">{title}</h3>
        {subtitle && <span className="hr-section-meta">{subtitle}</span>}
      </div>

      {items.length === 0 ? (
        <p className="hr-muted-note">{emptyLabel}</p>
      ) : (
        <ul className="hr-quality-list">
          {items.map((item) => (
            <li key={item.id} className="hr-quality-item">
              <span className="hr-quality-title">{item.title}</span>
              <span
                className={`hr-quality-metric ${tone === 'alert' ? 'is-alert' : 'is-warn'}`}
                title={item.tooltip ?? item.value}
                aria-label={item.tooltip ?? item.value}
                style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                {item.value}
              </span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function HrAnalyticsSection({
  levels,
  askedQuestions,
  content,
  activeSection,
}: HrAnalyticsSectionProps) {
  const { t, l10n } = useT();

  const lowestRatedItems: QualityItem[] = content.lowestRated.map((mission) => ({
    id: mission.id,
    title: l10n(mission.title),
    value: `+${mission.up} / −${mission.down}`,
  }));

  const mostSkippedItems: QualityItem[] = content.mostSkipped.map((mission) => ({
    id: mission.id,
    title: l10n(mission.title),
    value: `${mission.skipped}×`,
  }));

  const slowestItems: QualityItem[] = content.slowest.map((mission) => {
    const overPct = Math.round((mission.overPlan ?? 0) * 100);
    return {
      id: mission.id,
      title: l10n(mission.title),
      value: `+${overPct}%`,
      tooltip: `+${overPct}% ${t('hr.overPlan')}`,
    };
  });

  return (
    <>
      <div className="hr-section">
        <div className="hr-grid-12">
          {/* 1. Level Completion Progress */}
          <section
            id="hr-section-levels"
            className="hr-card hr-col-6 hr-stagger"
            aria-labelledby="hr-levels-title"
            data-active={activeSection === 'levels' || undefined}
            style={{ ...staggerStyle(0), scrollMarginTop: '84px' }}
          >
            <h2 id="hr-levels-title" className="hr-card-title">
              {t('hr.levels')}
            </h2>

            {levels.length === 0 ? (
              <p className="hr-muted-note" style={{ marginTop: 'var(--hr-sp-4)' }}>
                {t('hr.none')}
              </p>
            ) : (
              <ul className="hr-levels-list">
                {levels.map((level) => {
                  const ratio = Math.max(0, Math.min(1, level.missionsDone));
                  const donePct = Math.round(ratio * 100);
                  const popoverId = `hr-level-tip-${level.id}`;

                  return (
                    <li
                      key={level.id}
                      className="hr-level-row"
                      tabIndex={0}
                      aria-describedby={popoverId}
                    >
                      <div className="hr-level-head">
                        <span className="hr-level-title">{l10n(level.title)}</span>
                        <span className="hr-level-pct">{donePct}%</span>
                      </div>

                      <div className="hr-level-track" aria-hidden="true">
                        <span
                          className="hr-level-fill"
                          style={{ width: '100%', transform: `scaleX(${ratio})` }}
                        />
                      </div>

                      <div className="hr-level-meta">
                        <span>
                          {level.passed} / {level.leaders} {t('hr.passedTest')}
                        </span>
                        <span>
                          {level.failedAttempts} {t('hr.failedAttempts')}
                        </span>
                      </div>

                      <div id={popoverId} className="hr-level-popover" role="tooltip">
                        <div>
                          <strong>{donePct}%</strong> {t('hr.missionsDone')}
                        </div>
                        <div>
                          <strong>
                            {level.passed} / {level.leaders}
                          </strong>{' '}
                          {t('hr.passedTest')}
                        </div>
                        <div>
                          <strong>{level.failedAttempts}</strong> {t('hr.failedAttempts')}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 2. Most Asked Quiz Questions */}
          <section
            className="hr-card hr-col-6 hr-stagger"
            aria-labelledby="hr-asked-title"
            style={staggerStyle(1)}
          >
            <h2 id="hr-asked-title" className="hr-card-title">
              {t('hr.asked')}
            </h2>
            <p className="hr-card-desc">{t('hr.askedHint')}</p>

            {askedQuestions.length === 0 ? (
              <p className="hr-muted-note" style={{ marginTop: 'var(--hr-sp-4)' }}>
                {t('hr.none')}
              </p>
            ) : (
              <ol className="hr-ranked-list">
                {askedQuestions.map((question, index) => (
                  <li
                    key={`${question.missionId}-${question.questionIndex}`}
                    className="hr-ranked-row"
                  >
                    <span className="hr-rank-num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="hr-ranked-body">
                      <span className="hr-ranked-q">{l10n(question.question)}</span>
                      <span className="hr-ranked-mission">
                        {l10n(question.missionTitle)}
                      </span>
                    </div>
                    <span className="hr-ranked-count">{question.count}×</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      {/* 3. Content Quality — 3 Equal-Height Cards */}
      <section
        id="hr-section-content"
        className="hr-section hr-stagger"
        aria-labelledby="hr-content-title"
        data-active={activeSection === 'content' || undefined}
        style={staggerStyle(2)}
      >
        <div className="hr-section-head">
          <h2 id="hr-content-title" className="hr-section-title">
            {t('hr.content')}
          </h2>
        </div>

        <div className="hr-quality-grid">
          <QualityCard
            title={t('hr.lowestRated')}
            items={lowestRatedItems}
            tone="alert"
            emptyLabel={t('hr.none')}
          />

          <QualityCard
            title={t('hr.mostSkipped')}
            items={mostSkippedItems}
            tone="warn"
            emptyLabel={t('hr.none')}
          />

          <QualityCard
            title={t('hr.slowest')}
            subtitle={t('hr.overPlan')}
            items={slowestItems}
            tone="warn"
            emptyLabel={t('hr.none')}
          />
        </div>
      </section>
    </>
  );
}
