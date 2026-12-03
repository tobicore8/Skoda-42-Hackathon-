// A plain list of levels and missions with their unlock state, so the runner can be used end to end.
// The path view (#7) replaces this screen.
import { useEffect, useState } from 'react';
import { rankFor } from '../../../engine/rules';
import type { JourneyState, MissionStatus } from '../../../engine/unlock';
import type { Journey, Mission, Progress } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress } from '../api';
import { useT, type MessageKey } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';

export function JourneyList({ journeyId, onBack }: { journeyId: string; onBack: () => void }) {
  const { t, l10n } = useT();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [state, setState] = useState<JourneyState | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [open, setOpen] = useState<Mission | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([fetchJourney(journeyId), fetchProgress(journeyId)])
      .then(([j, p]) => { setJourney(j); setState(p.state); setProgress(p.progress); })
      .catch(() => setError(true));
  }, [journeyId]);

  if (error) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!journey || !state || !progress) return null;

  if (open) {
    return (
      <MissionRunner
        key={open.id}
        mission={open}
        journeyId={journeyId}
        onClose={() => setOpen(null)}
        onComplete={async (result) => {
          const saved = await completeMission({ journeyId, missionId: open.id, ...result });
          setState(saved.state);
          setProgress(saved.progress);
          setOpen(null);
        }}
      />
    );
  }

  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const row = ({ id, status }: { id: string; status: MissionStatus }) => (
    <li key={id} className={`mission ${status}`}>
      <span>{l10n(byId.get(id)!.title)}</span>
      {status === 'locked'
        ? <span className="muted">{t('status.locked')}</span>
        : <button type="button" className="button small" onClick={() => setOpen(byId.get(id)!)}>
            {t(status === 'done' ? 'status.done' : 'path.start')}
          </button>}
    </li>
  );

  return (
    <section>
      <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>
      <h2>{l10n(journey.title)}</h2>
      <p className="stats">
        {t('stats.line')
          .replace('{xp}', String(progress.xp))
          .replace('{rank}', String(rankFor(progress.xp).rank))
          .replace('{streak}', String(progress.streakDays))}
      </p>
      {progress.badges.length > 0 && (
        <ul className="badges" aria-label={t('stats.badges')}>
          {progress.badges.map((b) => <li key={b}>{badgeLabel(b, t)}</li>)}
        </ul>
      )}
      {journey.levels.map((level, i) => (
        <div key={level.id} className="level">
          <h3>{l10n(level.title)} <span className="muted">· {t(`level.${state.levels[i].status}`)}</span></h3>
          <ol className="missions">{state.levels[i].missions.map(row)}</ol>
          <h4>{t('path.test')}</h4>
          <ol className="missions">{state.levels[i].test.map(row)}</ol>
        </div>
      ))}
    </section>
  );
}

/** Badge ids come from the server. An id without a translation is shown as it is. */
function badgeLabel(id: string, t: (key: MessageKey) => string): string {
  const key = `badge.${id}` as MessageKey;
  return key in BADGE_KEYS ? t(key) : id;
}
const BADGE_KEYS: Partial<Record<MessageKey, true>> = {
  'badge.first-mission': true, 'badge.first-level': true, 'badge.all-types': true,
  'badge.streak-3': true, 'badge.scenario-survived': true, 'badge.real-meeting': true,
};
