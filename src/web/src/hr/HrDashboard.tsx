// HR dashboard (#35): stuck leaders with a mock reminder, level results, most asked quiz questions,
// content quality and the cohort table. Data comes from GET /api/hr/overview.
import { useEffect, useState } from 'react';
import type { Journey, Role } from '../../../shared/types';
import { fetchHrOverview, fetchJourneys, fetchLeaderDetail, saveLeaderProfile, sendReminder, type HrOverview, type LeaderDetail } from '../api';
import { useT } from '../i18n';
import { Illustration } from '../components/Illustration';
import { ProfileForm } from './ProfileForm';

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function HrDashboard({ role, onBack }: { role: Role; onBack?: () => void }) {
  const { t, l10n, locale } = useT();
  const [journeys, setJourneys] = useState<Pick<Journey, 'id' | 'title'>[]>([]);
  const [journeyId, setJourneyId] = useState('');
  const [unit, setUnit] = useState('');
  const [data, setData] = useState<HrOverview | null>(null);
  const [failed, setFailed] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [reminded, setReminded] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<LeaderDetail | null>(null);

  useEffect(() => {
    fetchJourneys().then(setJourneys).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    let ignore = false; // a slower earlier response must not overwrite a newer filter
    setFailed(false);
    fetchHrOverview(journeyId, unit).then((d) => { if (!ignore) setData(d); }).catch(() => { if (!ignore) setFailed(true); });
    return () => { ignore = true; };
  }, [journeyId, unit]);

  const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB') : t('hr.never'));
  const remind = (id: string) => sendReminder(id).then(() => setReminded((s) => new Set(s).add(id))).catch(() => setActionFailed(true));

  if (detail) {
    return (
      <section className="hr" aria-labelledby="hr-detail-title">
        <button type="button" className="button secondary small" onClick={() => setDetail(null)}>{t('hr.backToOverview')}</button>
        <h1 id="hr-detail-title" className="brand">{detail.displayName}</h1>
        <p className="muted">{detail.unit}. {t('hr.detailNote')}</p>
        <ProfileForm key={detail.id} initial={detail.profile}
          onSave={async (profile) => { await saveLeaderProfile(detail.id, profile); setDetail({ ...detail, profile }); }} />
        <h2>{t('hr.levels')}</h2>
        <ul className="hr-list">
          {detail.levels.map((l) => (
            <li key={l.id}>
              <span>{l10n(l.title)}</span>
              <span>{l.passed ? t('hr.passed') : t('hr.notPassed')}{l.score !== null && ` (${Math.round(l.score * 100)} %)`}, {t('hr.attempts')}: {l.attempts}</span>
            </li>
          ))}
        </ul>
        <h2>{t('hr.completed')}</h2>
        {detail.completed.length === 0 ? <p className="muted">{t('hr.none')}</p> : (
          <ul className="hr-list">
            {detail.completed.map((m) => (
              <li key={m.id}>
                <span>{l10n(m.title)}</span>
                <span>{date(m.at)}, {Math.round(m.seconds / 60)} min{m.score !== undefined && `, ${Math.round(m.score * 100)} %`}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  const stuck = data?.leaders.filter((l) => l.stuck) ?? [];
  const finished = data?.leaders.filter((l) => l.finished).length ?? 0;
  const openMeetings = data?.leaders.reduce((sum, l) => sum + l.pendingMeetings, 0) ?? 0;
  return (
    <section className="hr" aria-labelledby="hr-title">
      <div className="runner-head">
        <h1 id="hr-title" className="brand">{t('hr.title')}</h1>
        {onBack && <button type="button" className="button secondary small" onClick={onBack}>{t('hr.back')}</button>}
      </div>

      <div className="hr-filters">
        <label>
          {t('hr.journey')}
          <select value={journeyId || data?.journeyId || ''} onChange={(e) => setJourneyId(e.target.value)}>
            {journeys.map((j) => <option key={j.id} value={j.id}>{l10n(j.title)}</option>)}
          </select>
        </label>
        <label>
          {t('hr.unit')}
          <select value={unit} onChange={(e) => setUnit(e.target.value)}>
            <option value="">{t('hr.allUnits')}</option>
            {data?.units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
      </div>

      {failed && <p className="error" role="alert">{t('hr.loadFailed')}</p>}
      {actionFailed && <p className="error" role="alert">{t('hr.actionFailed')}</p>}
      {!data && !failed && <p className="muted">{t('hr.loading')}</p>}

      {data && data.leaders.length === 0 && (
        <div className="empty-state">
          <Illustration name="empty-answer" className="illustration illustration-empty" />
          <p>{t('hr.noLeaders')}</p>
        </div>
      )}

      {data && data.leaders.length > 0 && (
        <>
          <p className="hr-kpis">
            <span><strong>{data.leaders.length}</strong> {t('hr.kpiLeaders')}</span>
            <span><strong>{finished}</strong> {t('hr.kpiFinished')} ({pct(finished, data.leaders.length)} %)</span>
            <span><strong>{stuck.length}</strong> {t('hr.kpiStuck')}</span>
            <span><strong>{openMeetings}</strong> {t('hr.kpiMeetings')}</span>
          </p>
          <section className="hr-stuck" aria-labelledby="hr-stuck-title">
            <h2 id="hr-stuck-title">{t('hr.stuck')} ({stuck.length})</h2>
            <p>{t('hr.stuckHint')} {data.stuckDays} {t('hr.days')}.</p>
            {stuck.length === 0 ? <p>{t('hr.nobodyStuck')}</p> : (
              <ul className="hr-list">
                {stuck.map((l) => (
                  <li key={l.id}>
                    <span><strong>{l.displayName}</strong> {l.unit}, {t('hr.lastActive')}: {date(l.lastActive)}</span>
                    {reminded.has(l.id)
                      ? <span role="status">{t('hr.reminded')}</span>
                      : <button type="button" className="button small" onClick={() => remind(l.id)}>{t('hr.remind')}</button>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <h2>{t('hr.levels')}</h2>
          <ul className="hr-bars">
            {data.levels.map((l) => (
              <li key={l.id}>
                <span>{l10n(l.title)}</span>
                <span className="hr-bar" aria-hidden="true"><span style={{ width: `${Math.round(l.missionsDone * 100)}%` }} /></span>
                <span>{Math.round(l.missionsDone * 100)} % {t('hr.missionsDone')}, {l.passed} / {l.leaders} {t('hr.passedTest')}, {l.failedAttempts} {t('hr.failedAttempts')}</span>
              </li>
            ))}
          </ul>

          <h2>{t('hr.asked')}</h2>
          <p className="muted">{t('hr.askedHint')}</p>
          {data.askedQuestions.length === 0 ? <p className="muted">{t('hr.none')}</p> : (
            <ol className="hr-list">
              {data.askedQuestions.map((q) => (
                <li key={`${q.missionId}-${q.questionIndex}`}>
                  <span>{l10n(q.question)} <span className="muted">({l10n(q.missionTitle)})</span></span>
                  <span>{q.count}×</span>
                </li>
              ))}
            </ol>
          )}

          <h2>{t('hr.content')}</h2>
          <div className="hr-content">
            <ContentList title={t('hr.lowestRated')} items={data.content.lowestRated.map((m) => ({ id: m.id, title: l10n(m.title), value: `+${m.up} / −${m.down}` }))} />
            <ContentList title={t('hr.mostSkipped')} items={data.content.mostSkipped.map((m) => ({ id: m.id, title: l10n(m.title), value: `${m.skipped}×` }))} />
            <ContentList title={t('hr.slowest')} items={data.content.slowest.map((m) => ({ id: m.id, title: l10n(m.title), value: `+${Math.round(m.overPlan! * 100)} % ${t('hr.overPlan')}` }))} />
          </div>

          <h2>{t('hr.cohort')} ({data.leaders.length})</h2>
          <div className="hr-table-wrap">
            <table className="hr-table">
              <thead>
                <tr>
                  <th scope="col">{t('hr.leader')}</th>
                  <th scope="col">{t('hr.unit')}</th>
                  <th scope="col">{t('hr.progress')}</th>
                  <th scope="col">{t('hr.levelsPassed')}</th>
                  <th scope="col">{t('hr.pendingMeetings')}</th>
                  <th scope="col">{t('hr.lastActive')}</th>
                </tr>
              </thead>
              <tbody>
                {data.leaders.map((l) => (
                  <tr key={l.id} className={l.stuck ? 'is-stuck' : undefined}>
                    <th scope="row">
                      {role === 'hr'
                        ? <button type="button" className="link" onClick={() => fetchLeaderDetail(data.journeyId, l.id).then(setDetail).catch(() => setActionFailed(true))}>{l.displayName}</button>
                        : l.displayName}
                    </th>
                    <td>{l.unit}</td>
                    <td>{l.completed} / {l.total}</td>
                    <td>{l.levelsPassed}</td>
                    <td>{l.pendingMeetings}</td>
                    <td>{date(l.lastActive)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function ContentList({ title, items }: { title: string; items: { id: string; title: string; value: string }[] }) {
  const { t } = useT();
  return (
    <div>
      <h3>{title}</h3>
      {items.length === 0 ? <p className="muted">{t('hr.none')}</p> : (
        <ul className="hr-list">
          {items.map((i) => <li key={i.id}><span>{i.title}</span><span>{i.value}</span></li>)}
        </ul>
      )}
    </div>
  );
}
