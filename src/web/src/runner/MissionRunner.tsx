// Opens a mission with the renderer for its type and reports time spent and score.
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CompletionResult } from '../../../engine/progress';
import type { Mission } from '../../../shared/types';
import { setAssistantScreen } from '../assistant/screen';
import { useT, type MessageKey } from '../i18n';
import { JourneyIdContext } from './context';
import { LoadingBar } from '../components/Motion';
import { pickRenderer, type RendererResult } from './pick';
import { renderers } from './registry';
import { SourceList } from './SourceList';

interface Props {
  mission: Mission;
  journeyId: string;
  /** Saves the result. Reject to show an error and let the leader try again. */
  onComplete: (result: CompletionResult) => Promise<void>;
  onClose: () => void;
}

export function MissionRunner({ mission, journeyId, onComplete, onClose }: Props) {
  const { t, l10n } = useT();
  const started = useRef(Date.now());
  const [saving, setSaving] = useState(false);
  const busy = useRef(false); // blocks a double click before the saving state re-renders
  const [failed, setFailed] = useState(false);

  // While this mission is open, the assistant can answer questions about it.
  useEffect(() => {
    setAssistantScreen({ journeyId, missionId: mission.id });
    return () => setAssistantScreen(null);
  }, [journeyId, mission.id]);

  async function finish({ score }: RendererResult) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setFailed(false);
    const seconds = Math.round((Date.now() - started.current) / 1000);
    try {
      await onComplete(score === undefined ? { seconds } : { seconds, score });
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const pick = pickRenderer(renderers, mission.type);
  const meta = t('runner.meta').replace('{min}', String(mission.estMinutes)).replace('{xp}', String(mission.xp));

  return (
    <section className="runner" aria-busy={saving}>
      {saving && <LoadingBar label={t('motion.saving')} />}
      <header className="runner-head">
        <button type="button" className="button secondary small" onClick={onClose}>{t('runner.close')}</button>
        <span className="muted">{meta}</span>
      </header>
      <span className="type-tag">{t(`missionType.${mission.type}` as MessageKey)}</span>
      <h2>{l10n(mission.title)}</h2>
      <p className="muted">{l10n(mission.summary)}</p>
      <ErrorCard fallback={<p className="error" role="alert">{t('runner.crashed')}</p>}>
        {pick.kind === 'renderer' && (
          <JourneyIdContext.Provider value={journeyId}>
            <pick.component mission={mission} onComplete={finish} saving={saving} />
          </JourneyIdContext.Provider>
        )}
        {pick.kind === 'missing' && (
          <div className="notice">
            <p>{t('runner.missing')}</p>
            <button type="button" className="button" disabled={saving} onClick={() => finish({})}>{t('runner.markDone')}</button>
          </div>
        )}
        {pick.kind === 'unknown' && <p className="error" role="alert">{t('runner.unknown')}</p>}
      </ErrorCard>
      <SourceList ids={mission.sources} />
      {failed && <p className="error" role="alert">{t('runner.saveFailed')}</p>}
    </section>
  );
}

/** Shows the fallback instead of crashing the app when a renderer throws. */
class ErrorCard extends Component<{ fallback: ReactNode; children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false };
  static getDerivedStateFromError() { return { crashed: true }; }
  componentDidCatch(error: unknown) { console.error('Mission renderer crashed', error); }
  render() { return this.state.crashed ? this.props.fallback : this.props.children; }
}
