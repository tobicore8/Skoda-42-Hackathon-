// Loads a journey and its progress, shows the path and opens missions in the runner.
import { useEffect, useState } from 'react';
import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission, Progress } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress } from '../api';
import { useT } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';
import { PathView } from './PathView';

export function JourneyList({ journeyId, onBack }: { journeyId: string; onBack: () => void }) {
  const { t } = useT();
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

  return <PathView journey={journey} state={state} progress={progress} onOpen={setOpen} onBack={onBack} />;
}
