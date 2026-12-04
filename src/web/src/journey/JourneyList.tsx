// Loads a journey and its progress, shows the topic dashboard or the path and opens missions in the runner.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { LevelTestResult } from '../../../engine/levelTest';
import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission, Progress, Topic } from '../../../shared/types';
import { completeMission, fetchJourney, fetchProgress, postEvent } from '../api';
import { Skeleton, Toast, View } from '../components/Motion';
import { useLiveRefresh } from '../hooks/useLiveRefresh';
import { useT } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';
import { isJourneyComplete } from './completion';
import { DailySprint } from './DailySprint';
import { GameBar } from './GameBar';
import { JourneyComplete } from './JourneyComplete';
import { LevelResult } from './LevelResult';
import { MissionRating } from './MissionRating';
import { PathView } from './PathView';
import { planSprint, recordSprintTask, type SprintSession } from './sprint';
import { TopicDashboard } from './TopicDashboard';

export function JourneyList({ journeyId, unlockAll = false, onBack }: { journeyId: string; unlockAll?: boolean; onBack: () => void }) {
  const { t, l10n } = useT();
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
  const [toastXp, setToastXp] = useState<number | null>(null);
  const [completedMission, setCompletedMission] = useState<Mission | null>(null);
  const hideToast = useCallback(() => setToastXp(null), []);

  function openMission(mission: Mission) {
    setCompletedMission(null);
    setOpen(mission);
  }

  const loadJourney = useCallback((silent = false) => {
    Promise.all([fetchJourney(journeyId), fetchProgress(journeyId)])
      .then(([j, p]) => { setJourney(j); setState(p.state); setProgress(p.progress); setError(false); })
      .catch(() => { if (!silent) setError(true); });
  }, [journeyId]);

  useEffect(() => {
    loadJourney(false);
  }, [loadJourney, unlockAll]);

  // Refetch journey and progress on tab focus so HR profile switches or newly published missions appear without reload (#156).
  useLiveRefresh(useCallback(() => loadJourney(true), [loadJourney]), { enabled: !open });

  // HR's "most often left unfinished" needs to know a mission was opened (#121). Once per opened mission,
  // not for missions already done; the ref also stops React's dev double effect from sending it twice.
  const startedSent = useRef<string | null>(null);
  useEffect(() => {
    if (!open || !progress || open.id in progress.completed || startedSent.current === open.id) return;
    startedSent.current = open.id;
    postEvent({ type: 'mission_started', missionId: open.id }).catch(() => {});
  }, [open, progress]);

  if (error) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!journey || !state || !progress) return <Skeleton lines={2} cards={4} />;

  // Each screen gets a depth so the View can slide forward into it and back out of it.
  const show = (id: string, depth: number, content: ReactNode) => (
    <>
      {completedMission && <MissionRating journeyId={journeyId} missionId={completedMission.id} title={l10n(completedMission.title)} />}
      <View id={id} depth={depth}>{content}</View>
      {toastXp !== null && (
        <Toast onDone={hideToast} message={<>{t('motion.missionDone')}{toastXp > 0 && <> <strong>+{toastXp} XP</strong></>}</>} />
      )}
    </>
  );

  if (testResult) {
    const level = journey.levels.find((l) => l.id === testResult.levelId)!;
    return show(`result-${level.id}`, 3, <LevelResult result={testResult} level={level} onContinue={() => setTestResult(null)} />);
  }

  if (open) {
    return show(`mission-${open.id}`, 2, (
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
          setToastXp(saved.progress.xp - progress.xp);
          setCompletedMission(saved.progress.completed[open.id] ? open : null);
          setOpen(null);
        }}
      />
    ));
  }

  const tasks = session?.pending.length ? session.pending : planSprint(journey, state);

  const homeId = showPath ? 'path' : topic ? `topic-${topic}` : 'topics';
  return show(homeId, showPath || topic ? 1 : 0, (
    <>
      <GameBar progress={progress} />
      {isJourneyComplete(state) ? <JourneyComplete journey={journey} progress={progress} /> : (
        <DailySprint
          tasks={tasks}
          progress={progress}
          session={session}
          onContinue={() => {
            if (!tasks.length) return;
            if (!session?.pending.length) setSession({ pending: tasks, xp: 0 });
            openMission(tasks[0]);
          }}
        />
      )}
      {showPath ? (
        <>
          <p><button type="button" className="button secondary small" onClick={() => setShowPath(false)}>{t('topics.showTopics')}</button></p>
          <PathView journey={journey} state={state} progress={progress} onOpen={openMission} onBack={onBack} />
        </>
      ) : (
        <TopicDashboard journey={journey} state={state} onOpen={openMission} onShowPath={() => setShowPath(true)} onBack={onBack} selected={topic} onSelect={setTopic} />
      )}
    </>
  ));
}
