// Management dashboard: aggregates per unit. No names. Small units are merged or hidden by the server.
// Layout: an emerald side panel to pick a unit, KPI cards, a unit comparison, topic gaps and the weekly trend.
// Motion (theme.css "Motion layer" rules): cards rise in with a short stagger, bars and lines grow with transform,
// a unit switch cross-fades the cards. Transform and opacity only; nothing moves under reduced motion.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Kpis, Management } from '../../../server/management';
import { fetchManagement } from '../api';
import { Illustration } from '../components/Illustration';
import { Skeleton } from '../components/Motion';
import { useT, type MessageKey } from '../i18n';
import { clampShare, donutDash, linePoints, niceMax, pathOf, staggerIndex } from './chartRules';
import './mgmt.css';

const percent = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)} %`);

interface Row { label: MessageKey; value: (k: Kpis) => string; share?: (k: Kpis) => number | null }

const ROWS: Row[] = [
  { label: 'mgmt.leaders', value: (k) => String(k.leaders) },
  { label: 'mgmt.completion', value: (k) => percent(k.completionRate), share: (k) => k.completionRate },
  { label: 'mgmt.daysLevel1', value: (k) => (k.medianDaysLevel1 === null ? '–' : String(k.medianDaysLevel1)) },
  { label: 'mgmt.active7d', value: (k) => percent(k.activeShare7d), share: (k) => k.activeShare7d },
  { label: 'mgmt.meetingHrbp', value: (k) => percent(k.meetingCompletion.hrbp), share: (k) => k.meetingCompletion.hrbp },
  { label: 'mgmt.meetingMentor', value: (k) => percent(k.meetingCompletion.mentor), share: (k) => k.meetingCompletion.mentor },
  { label: 'mgmt.testPass', value: (k) => percent(k.levelTestPassRate), share: (k) => k.levelTestPassRate },
  { label: 'mgmt.rating', value: (k) => percent(k.positiveRatingShare), share: (k) => k.positiveRatingShare },
];

const rise = (i: number) => ({ '--i': staggerIndex(i) }) as CSSProperties;

export function ManagementDashboard({ onBack }: { onBack?: () => void }) {
  const { t, locale } = useT();
  const [data, setData] = useState<Management | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => { fetchManagement().then(setData).catch(() => setFailed(true)); }, []);
  if (failed) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!data) return <Skeleton lines={2} cards={4} />;

  const columns = [
    ...(data.overall ? [{ key: 'overall', name: t('mgmt.overall'), kpis: data.overall }] : []),
    ...data.units.map((u) => ({ key: u.unit, name: u.unit === 'other' ? t('mgmt.otherUnits') : u.unit, kpis: u.kpis })),
  ];
  // A KPI the journey cannot produce (e.g. no mentor meeting) would be all dashes: leave the row out.
  const shownRows = ROWS.filter((r) => columns.some((c) => r.value(c.kpis) !== '–'));
  const current = columns.find((c) => c.key === selected) ?? columns[0];
  const updated = new Date(data.generatedAt).toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <section className="mgmt mgmt-shell">
      <aside className="mgmt-side">
        <div className="mgmt-profile">
          <span className="mgmt-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28"><path d="M4 20V10h3v10H4Zm6.5 0V4h3v16h-3ZM17 20v-7h3v7h-3Z" /></svg>
          </span>
          <p className="mgmt-side-label">{t('role.manager')}</p>
          <h2 className="mgmt-side-title">{t('mgmt.title')}</h2>
        </div>
        {columns.length > 0 && (
          <nav aria-label={t('mgmt.units')}>
            <ul className="mgmt-units">
              {columns.map((c) => (
                <li key={c.key}>
                  <button type="button" aria-pressed={c.key === current?.key} onClick={() => setSelected(c.key)}>
                    <span>{c.name}</span>
                    <span className="mgmt-unit-count">{c.kpis.leaders}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="mgmt-privacy" role="note">
          <p className="mgmt-side-label">{t('mgmt.privacyTitle')}</p>
          <p>
            {t('mgmt.privacy').replace('{k}', String(data.k))}
            {data.privacy.mergedUnits > 0 && !data.privacy.hidden && ` ${t('mgmt.merged')}`}
            {data.privacy.hidden && ` ${t('mgmt.hidden').replace('{n}', String(data.privacy.hiddenLeaders))}`}
          </p>
        </div>
      </aside>

      <div className="mgmt-main">
        <header className="mgmt-top">
          {onBack && <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>}
          <div>
            <h3 className="mgmt-heading">{current ? current.name : t('mgmt.title')}</h3>
            <p className="mgmt-updated">{t('mgmt.updated').replace('{date}', updated)}</p>
          </div>
        </header>

        {!current ? (
          <div className="empty-state mgmt-card">
            <Illustration name="empty-answer" className="illustration illustration-empty" />
            <p>{t('mgmt.empty')}</p>
          </div>
        ) : (
          <ul className="mgmt-kpis" key={current.key} aria-label={t('mgmt.kpis')}>
            {shownRows.map((r, i) => (
              <li key={r.label} className="mgmt-card mgmt-kpi mgmt-rise" style={rise(i)}>
                <span className="mgmt-kpi-label">{t(r.label)}</span>
                <span className="mgmt-kpi-body">
                  <strong className="mgmt-kpi-value">{r.value(current.kpis)}</strong>
                  {r.share && r.share(current.kpis) !== null && <Donut share={r.share(current.kpis)} />}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mgmt-grid">
          {data.units.length > 0 && current && (
            <UnitChart columns={columns.filter((c) => c.key !== 'overall')} currentKey={current.key} onPick={setSelected} />
          )}

          <article className="mgmt-card mgmt-rise" style={rise(2)}>
            <h3>{t('mgmt.topicGaps')}</h3>
            {data.topicGaps.length === 0 ? <p className="muted">{t('mgmt.noGaps')}</p> : (
              <ul className="mgmt-bars">
                {data.topicGaps.map((g) => (
                  <li key={g.topic}>
                    <span className="mgmt-bar-label">{t(`topic.${g.topic}.title` as MessageKey)}</span>
                    <span className="mgmt-bar-value">{percent(g.averageScore)}</span>
                    <span className="mgmt-track"><span className="mgmt-fill" style={{ transform: `scaleX(${clampShare(g.averageScore)})` }} /></span>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <TrendChart trend={data.trend} />
        </div>

        {columns.length > 0 && (
          <details className="mgmt-card mgmt-details">
            <summary>{t('mgmt.table')}</summary>
            <div className="table-wrap expand-in">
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
              <table>
                <caption className="sr-only">{t('mgmt.trend')}</caption>
                <thead><tr><th scope="col">{t('mgmt.week')}</th><th scope="col">{t('mgmt.completions')}</th><th scope="col">{t('mgmt.active7d')}</th></tr></thead>
                <tbody>
                  {data.trend.map((w) => <tr key={w.weekStart}><th scope="row">{w.weekStart}</th><td>{w.completions}</td><td>{percent(w.activeShare)}</td></tr>)}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

/** Small ring next to a percentage. Decorative: the number beside it carries the value. */
function Donut({ share }: { share: number | null }) {
  return (
    <svg className="mgmt-donut" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="17" className="mgmt-donut-track" />
      <circle cx="22" cy="22" r="17" className="mgmt-donut-arc" strokeDasharray={donutDash(share, 17)} />
    </svg>
  );
}

interface Column { key: string; name: string; kpis: Kpis }

/** Grouped bars per unit: finished the journey and made progress in the last 7 days. */
function UnitChart({ columns, currentKey, onPick }: { columns: Column[]; currentKey: string; onPick: (key: string) => void }) {
  const { t } = useT();
  const series = [
    { key: 'completion', label: t('mgmt.completion'), value: (k: Kpis) => k.completionRate },
    { key: 'active', label: t('mgmt.active7d'), value: (k: Kpis) => k.activeShare7d },
  ];
  return (
    <article className="mgmt-card mgmt-wide mgmt-rise" style={rise(1)}>
      <h3>{t('mgmt.compare')}</h3>
      <ul className="mgmt-legend">
        {series.map((s) => <li key={s.key}><span className={`mgmt-swatch ${s.key}`} aria-hidden="true" />{s.label}</li>)}
      </ul>
      <div className={`mgmt-columns${columns.some((c) => c.key === currentKey) ? ' has-pick' : ''}`} role="group" aria-label={t('mgmt.compareAlt')}>
        <span className="mgmt-gridline top" aria-hidden="true" data-label="100 %" />
        <span className="mgmt-gridline mid" aria-hidden="true" data-label="50 %" />
        {columns.map((c) => (
          <button
            type="button"
            key={c.key}
            className="mgmt-column"
            aria-pressed={c.key === currentKey}
            onClick={() => onPick(c.key)}
          >
            <span className="mgmt-column-bars">
              {series.map((s) => (
                <span key={s.key} className={`mgmt-column-bar ${s.key}`}>
                  <span style={{ transform: `scaleY(${clampShare(s.value(c.kpis))})` }} />
                </span>
              ))}
            </span>
            <span className="mgmt-column-name">{c.name}</span>
            <span className="mgmt-column-values">{series.map((s) => percent(s.value(c.kpis))).join(' · ')}</span>
          </button>
        ))}
      </div>
    </article>
  );
}

const CHART_H = 148;

/** Width of an element in CSS pixels, so the chart draws at real size and its text stays readable on phones. */
function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Weekly completions as a line that draws itself from left to right. */
function TrendChart({ trend }: { trend: Management['trend'] }) {
  const { t } = useT();
  const [ref, width] = useWidth(640);
  const BOX = { left: 36, top: 10, width: width - 36 - 20, height: 110 };
  const max = niceMax(Math.max(0, ...trend.map((w) => w.completions)));
  const points = linePoints(trend.map((w) => w.completions), BOX, max);
  const labelled = new Set([0, Math.floor((trend.length - 1) / 2), trend.length - 1]);
  return (
    <article className="mgmt-card mgmt-full mgmt-rise" style={rise(3)}>
      <h3>{t('mgmt.trend')}</h3>
      <div ref={ref}>
      <svg className="mgmt-trend" viewBox={`0 0 ${width} ${CHART_H}`} width={width} height={CHART_H} role="img" aria-label={t('mgmt.trendAlt')}>
        <defs>
          <clipPath id="mgmt-reveal"><rect className="mgmt-reveal" x="0" y="0" width={width} height={CHART_H} /></clipPath>
        </defs>
        {[0, 0.5, 1].map((f) => {
          const y = BOX.top + BOX.height - f * BOX.height;
          return (
            <g key={f} className="mgmt-axis">
              <line x1={BOX.left} x2={BOX.left + BOX.width} y1={y} y2={y} />
              <text x={BOX.left - 6} y={y + 3} textAnchor="end">{Math.round(max * f)}</text>
            </g>
          );
        })}
        <g clipPath="url(#mgmt-reveal)">
          <path className="mgmt-line" d={pathOf(points)} />
          {points.map((p, i) => (
            <circle key={trend[i].weekStart} className="mgmt-dot" cx={p.x} cy={p.y} r="3.5">
              <title>{`${trend[i].weekStart}: ${trend[i].completions}`}</title>
            </circle>
          ))}
        </g>
        {points.map((p, i) => labelled.has(i) && (
          <text key={trend[i].weekStart} className="mgmt-axis-x" x={p.x} y={142} textAnchor="middle">{trend[i].weekStart.slice(5)}</text>
        ))}
      </svg>
      </div>
    </article>
  );
}
