// Loads a journey and its progress, shows the path and opens missions in the runner.
import { useEffect, useState } from 'react';
import type { LevelTestResult } from '../../../engine/levelTest';
import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission, Progress } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress, saveProfile } from '../api';
import { useT } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';
import { Onboarding } from './Onboarding';
import { LevelResult } from './LevelResult';
import { PathView } from './PathView';

export function JourneyList({ journeyId, onBack }: { journeyId: string; onBack: () => void }) {
  const { t } = useT();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [state, setState] = useState<JourneyState | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [open, setOpen] = useState<Mission | null>(null);
  const [profileSet, setProfileSet] = useState(true);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);
  const [testResult, setTestResult] = useState<LevelTestResult | null>(null);

  useEffect(() => {
    Promise.all([fetchJourney(journeyId), fetchProgress(journeyId)])
      .then(([j, p]) => { setJourney(j); setState(p.state); setProgress(p.progress); setProfileSet(p.profileSet); })
      .catch(() => setError(true));
  }, [journeyId]);

  if (error) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!journey || !state || !progress) return null;

  if (!profileSet || editing) {
    return (
      <Onboarding
        initial={progress.profile}
        onCancel={profileSet ? () => setEditing(false) : undefined}
        onSave={async (profile) => {
          const saved = await saveProfile(journeyId, profile);
          setState(saved.state);
          setProgress(saved.progress);
          setProfileSet(true);
          setEditing(false);
        }}
      />
    );
  }

  if (testResult) {
    const level = journey.levels.find((l) => l.id === testResult.levelId)!;
    return <LevelResult result={testResult} level={level} onContinue={() => setTestResult(null)} />;
  }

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
          setTestResult(saved.levelResult ?? null);
          setOpen(null);
        }}
      />
    );
  }

  return <PathView journey={journey} state={state} progress={progress} onOpen={setOpen} onBack={onBack} onEditProfile={() => setEditing(true)} />;
}
