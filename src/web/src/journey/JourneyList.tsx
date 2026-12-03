// Loads a journey and its progress, shows the topic dashboard or the path and opens missions in the runner.
import { useEffect, useRef, useState } from 'react';
import type { LevelTestResult } from '../../../engine/levelTest';
import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission, Progress, Topic } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress, postEvent } from '../api';
import { useT } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';
import { DailySprint } from './DailySprint';
import { LevelResult } from './LevelResult';
import { PathView } from './PathView';
import { planSprint, recordSprintTask, type SprintSession } from './sprint';
import { TopicDashboard } from './TopicDashboard';

export function JourneyList({ journeyId, unlockAll = false, onBack }: { journeyId: string; unlockAll?: boolean; onBack: () => void }) {
  const { t } = useT();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [state, setState] = useState<JourneyState | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [open, setOpen] = useState<Mission | null>(null);
  const [session, setSession] = useState<SprintSession | null>(null);
  const [error, setError] = useState(false);
  const [testResult, setTestResult] = useState<LevelTestResult | null>(null);
  // Home is the topic dashboard; the whole path is one tap away.
  const [showPath, setShowPath] = useState(false);
  const [topic, setTopic] = useState<Topic | null>(null);

  useEffect(() => {
    Promise.all([fetchJourney(journeyId), fetchProgress(journeyId)])
      .then(([j, p]) => { setJourney(j); setState(p.state); setProgress(p.progress); })
      .catch(() => setError(true));
  }, [journeyId, unlockAll]);

  // HR's "most often left unfinished" needs to know a mission was opened (#121). Once per opened mission,
  // not for missions already done; the ref also stops React's dev double effect from sending it twice.
  const startedSent = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !progress || open.id in progress.completed || startedSent.current === open.id) return;
    startedSent.current = open.id;
    postEvent({ type: 'mission_started', missionId: open.id }).catch(() => {});
  }, [open, progress]);

  if (error) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!journey || !state || !progress) return null;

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
      {showPath ? (
        <>
          <p><button type="button" className="button secondary small" onClick={() => setShowPath(false)}>{t('topics.showTopics')}</button></p>
          <PathView journey={journey} state={state} progress={progress} onOpen={setOpen} onBack={onBack} />
        </>
      ) : (
        <TopicDashboard journey={journey} state={state} onOpen={setOpen} onShowPath={() => setShowPath(true)} onBack={onBack} selected={topic} onSelect={setTopic} />
      )}
    </>
  );
}
