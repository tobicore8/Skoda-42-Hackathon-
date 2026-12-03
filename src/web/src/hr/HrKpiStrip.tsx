// Interactive 4-card KPI strip with cursor-tracking emerald spotlight, tabular count-up,
// and one-click cohort filtering for the HR Operations Cockpit.
import type { ReactNode } from 'react';
import { useT } from '../i18n';
import { staggerStyle, useCountUp, useSpotlight } from './hrMotion';
import type { CohortFilter, HrKpiStripProps } from './hrTypes';

const DEFAULT_STUCK_DAYS = 7;

const pct = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

interface FilterKpiCardProps {
  index: number;
  label: string;
  value: number;
  unit?: string;
  tone: 'emerald' | 'warn';
  active: boolean;
  onClick: () => void;
  sub: ReactNode;
}

function FilterKpiCard({
  index,
  label,
  value,
  unit,
  tone,
  active,
  onClick,
  sub,
}: FilterKpiCardProps) {
  const spotlight = useSpotlight<HTMLButtonElement>();
  const animatedValue = useCountUp(value);

  const className = [
    'hr-kpi-card',
    'hr-stagger',
    tone === 'warn' ? 'is-warn' : 'is-emerald',
    active ? 'is-active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={spotlight.ref}
      type="button"
      className={className}
      style={staggerStyle(index)}
      aria-pressed={active}
      onClick={onClick}
      onPointerMove={spotlight.onPointerMove}
      onPointerLeave={spotlight.onPointerLeave}
    >
      <span className="hr-kpi-head">
        <span className="hr-kpi-label">{label}</span>
        <span className="hr-kpi-dot" aria-hidden="true" />
      </span>

      <span className="hr-kpi-value-row">
        <span className="hr-kpi-value">{animatedValue}</span>
        {unit !== undefined && <span className="hr-kpi-unit">{unit}</span>}
      </span>

      <span className="hr-kpi-sub">{sub}</span>
    </button>
  );
}

interface StaticKpiCardProps {
  index: number;
  label: string;
  value: number;
  sub: ReactNode;
}

function StaticKpiCard({ index, label, value, sub }: StaticKpiCardProps) {
  const spotlight = useSpotlight<HTMLDivElement>();
  const animatedValue = useCountUp(value);

  return (
    <div
      ref={spotlight.ref}
      className="hr-kpi-card hr-stagger"
      style={{ ...staggerStyle(index), cursor: 'default' }}
      onPointerMove={spotlight.onPointerMove}
      onPointerLeave={spotlight.onPointerLeave}
    >
      <span className="hr-kpi-head">
        <span className="hr-kpi-label">{label}</span>
        <span className="hr-kpi-dot" aria-hidden="true" />
      </span>

      <span className="hr-kpi-value-row">
        <span className="hr-kpi-value">{animatedValue}</span>
      </span>

      <span className="hr-kpi-sub">{sub}</span>
    </div>
  );
}

export function HrKpiStrip({
  totalLeaders,
  finishedCount,
  stuckCount,
  openMeetingsCount,
  activeFilter,
  onSelectFilter,
}: HrKpiStripProps) {
  const { t } = useT();

  const completionPct = pct(finishedCount, totalLeaders);
  const animatedCompletionPct = useCountUp(completionPct);
  const completionRatio = Math.max(
    0,
    Math.min(1, totalLeaders > 0 ? finishedCount / totalLeaders : 0),
  );

  const toggleFilter = (target: CohortFilter) => {
    if (target === 'all') {
      onSelectFilter('all');
      return;
    }
    onSelectFilter(activeFilter === target ? 'all' : target);
  };

  const stuckSublabel =
    stuckCount === 0
      ? t('hr.kpiAllOnTrack')
      : t('hr.kpiNeedFollowUp').replace('{days}', String(DEFAULT_STUCK_DAYS));

  return (
    <div className="hr-kpi-grid" role="region" aria-label={t('mgmt.kpis')}>
      <FilterKpiCard
        index={0}
        label={t('hr.kpiLeaders')}
        value={totalLeaders}
        tone="emerald"
        active={activeFilter === 'all'}
        onClick={() => toggleFilter('all')}
        sub={<span>{t('hr.cohort')}</span>}
      />

      <FilterKpiCard
        index={1}
        label={t('hr.kpiFinished')}
        value={finishedCount}
        unit={`${animatedCompletionPct}%`}
        tone="emerald"
        active={activeFilter === 'finished'}
        onClick={() => toggleFilter('finished')}
        sub={
          <>
            <span className="hr-kpi-track" aria-hidden="true">
              <span
                className="hr-kpi-track-fill"
                style={{ width: '100%', transform: `scaleX(${completionRatio})` }}
              />
            </span>
            <span>{t('hr.kpiCompletionRate')}</span>
          </>
        }
      />

      <FilterKpiCard
        index={2}
        label={t('hr.kpiStuck')}
        value={stuckCount}
        tone={stuckCount > 0 ? 'warn' : 'emerald'}
        active={activeFilter === 'stuck'}
        onClick={() => toggleFilter('stuck')}
        sub={<span>{stuckSublabel}</span>}
      />

      <StaticKpiCard
        index={3}
        label={t('hr.kpiMeetings')}
        value={openMeetingsCount}
        sub={<span>{t('hr.kpiScheduledOpen')}</span>}
      />
    </div>
  );
}
