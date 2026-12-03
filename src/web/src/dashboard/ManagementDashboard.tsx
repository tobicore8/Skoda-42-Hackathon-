// Management dashboard: aggregates per unit. No names. Small units are merged or hidden by the server.
import { useEffect, useState } from 'react';
import type { Kpis, Management } from '../../../server/management';
import { fetchManagement } from '../api';
import { Illustration } from '../components/Illustration';
import { Skeleton } from '../components/Motion';
import { useT, type MessageKey } from '../i18n';

const percent = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)} %`);

const ROWS: { label: MessageKey; value: (k: Kpis) => string }[] = [
  { label: 'mgmt.leaders', value: (k) => String(k.leaders) },
  { label: 'mgmt.completion', value: (k) => percent(k.completionRate) },
  { label: 'mgmt.daysLevel1', value: (k) => (k.medianDaysLevel1 === null ? '–' : String(k.medianDaysLevel1)) },
  { label: 'mgmt.active7d', value: (k) => percent(k.activeShare7d) },
  { label: 'mgmt.meetingHrbp', value: (k) => percent(k.meetingCompletion.hrbp) },
  { label: 'mgmt.meetingMentor', value: (k) => percent(k.meetingCompletion.mentor) },
  { label: 'mgmt.testPass', value: (k) => percent(k.levelTestPassRate) },
  { label: 'mgmt.rating', value: (k) => percent(k.positiveRatingShare) },
];

export function ManagementDashboard({ onBack }: { onBack?: () => void }) {
  const { t } = useT();
  const [data, setData] = useState<Management | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => { fetchManagement().then(setData).catch(() => setFailed(true)); }, []);
  if (failed) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!data) return <Skeleton lines={2} cards={3} />;

  const columns = [
    ...(data.overall ? [{ key: 'overall', name: t('mgmt.overall'), kpis: data.overall }] : []),
    ...data.units.map((u) => ({ key: u.unit, name: u.unit === 'other' ? t('mgmt.otherUnits') : u.unit, kpis: u.kpis })),
  ];
  // A KPI the journey cannot produce (e.g. no mentor meeting) would be all dashes: leave the row out.
  const shownRows = ROWS.filter((r) => columns.some((c) => r.value(c.kpis) !== '–'));
  const maxCompletions = Math.max(1, ...data.trend.map((w) => w.completions));

  return (
    <section className="mgmt">
      {onBack && <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>}
      <h2>{t('mgmt.title')}</h2>
      <p className="notice">
        {t('mgmt.privacy').replace('{k}', String(data.k))}
        {data.privacy.mergedUnits > 0 && !data.privacy.hidden && ` ${t('mgmt.merged')}`}
        {data.privacy.hidden && ` ${t('mgmt.hidden').replace('{n}', String(data.privacy.hiddenLeaders))}`}
      </p>

      {columns.length === 0 ? (
        <div className="empty-state">
          <Illustration name="empty-answer" className="illustration illustration-empty" />
          <p>{t('mgmt.empty')}</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">{t('mgmt.kpis')}</caption>
            <thead>
              <tr><th scope="col">{t('mgmt.kpis')}</th>{columns.map((c) => <th key={c.key} scope="col">{c.name}</th>)}</tr>
            </thead>
            <tbody>
              {shownRows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{t(r.label)}</th>
                  {columns.map((c) => <td key={c.key}>{r.value(c.kpis)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>{t('mgmt.topicGaps')}</h3>
      {data.topicGaps.length === 0 ? <p className="muted">{t('mgmt.noGaps')}</p> : (
        <ul className="bars">
          {data.topicGaps.map((g) => (
            <li key={g.topic}>
              <span className="bar-label">{t(`topic.${g.topic}.title` as MessageKey)}</span>
              <span className="bar-track"><span className="bar-fill" style={{ width: `${g.averageScore * 100}%` }} /></span>
              <span className="bar-value">{percent(g.averageScore)}</span>
            </li>
          ))}
        </ul>
      )}

      <h3>{t('mgmt.trend')}</h3>
      <svg className="trend" viewBox="0 0 320 120" role="img" aria-label={t('mgmt.trendAlt')}>
        {data.trend.map((w, i) => {
          const h = (w.completions / maxCompletions) * 90;
          return (
            <g key={w.weekStart}>
              <rect x={i * 40 + 8} y={100 - h} width={24} height={h} rx={4}>
                <title>{`${w.weekStart}: ${w.completions}`}</title>
              </rect>
              {(i === 0 || i === data.trend.length - 1) && <text x={i * 40 + 20} y={114} textAnchor="middle">{w.weekStart.slice(5)}</text>}
            </g>
          );
        })}
      </svg>
      <details>
        <summary>{t('mgmt.table')}</summary>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">{t('mgmt.week')}</th><th scope="col">{t('mgmt.completions')}</th><th scope="col">{t('mgmt.active7d')}</th></tr></thead>
            <tbody>
              {data.trend.map((w) => <tr key={w.weekStart}><th scope="row">{w.weekStart}</th><td>{w.completions}</td><td>{percent(w.activeShare)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
