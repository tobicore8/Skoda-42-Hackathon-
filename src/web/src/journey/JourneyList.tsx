// A plain list of levels and missions with their unlock state, so the runner can be used end to end.
// The path view (#7) replaces this screen.
import { useEffect, useState } from 'react';
import type { JourneyState, MissionStatus } from '../../../engine/unlock';
import type { Journey, Mission } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress } from '../api';
import { l10n, t } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';

export function JourneyList({ journeyId, onBack }: { journeyId: string; onBack: () => void }) {
  const [journey, setJourney] = useState<Journey | null>(null);
  const [state, setState] = useState<JourneyState | null>(null);
  const [open, setOpen] = useState<Mission | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.all([fetchJourney(journeyId), fetchProgress(journeyId)])
      .then(([j, p]) => { setJourney(j); setState(p.state); })
      .catch(() => setError(true));
  }, [journeyId]);

  if (error) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!journey || !state) return null;

  if (open) {
    return (
      <MissionRunner
        key={open.id}
        mission={open}
        onClose={() => setOpen(null)}
        onComplete={async (result) => {
          const saved = await completeMission({ journeyId, missionId: open.id, ...result });
          setState(saved.state);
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
