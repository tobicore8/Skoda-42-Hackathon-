// Loads a journey and its progress, shows the path and opens missions in the runner.
import { useEffect, useState } from 'react';
import type { LevelTestResult } from '../../../engine/levelTest';
import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission, Progress } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress, saveProfile } from '../api';
import { useT } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';
import { DailySprint } from './DailySprint';
import { Onboarding } from './Onboarding';
import { LevelResult } from './LevelResult';
import { PathView } from './PathView';
import { planSprint, recordSprintTask, type SprintSession } from './sprint';

export function JourneyList({ journeyId, onBack }: { journeyId: string; onBack: () => void }) {
  const { t } = useT();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [state, setState] = useState<JourneyState | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [open, setOpen] = useState<Mission | null>(null);
  const [session, setSession] = useState<SprintSession | null>(null);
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
          setSession((current) => recordSprintTask(current, open.id, saved.state, saved.progress.xp - progress.xp));
          setState(saved.state);
          setProgress(saved.progress);
          setTestResult(saved.levelResult ?? null);
          setOpen(null);
        }}
      />
    );
  }

  const tasks = session?.pending.length ? session.pending : planSprint(journey, state);

  return (
    <>
      <DailySprint
        tasks={tasks}
        progress={progress}
        session={session}
        onContinue={() => {
          if (!tasks.length) return;
          if (!session?.pending.length) setSession({ pending: tasks, xp: 0 });
          setOpen(tasks[0]);
        }}
      />
      <PathView journey={journey} state={state} progress={progress} onOpen={setOpen} onBack={onBack} onEditProfile={() => setEditing(true)} />
    </>
  );
}
