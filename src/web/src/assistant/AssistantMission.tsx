// Renderer for missions of type 'assistant': do the task by asking the assistant, then mark it done.
import { useState } from 'react';
import { useT } from '../i18n';
import type { RendererProps } from '../runner/pick';
import { AssistantChat } from './AssistantChat';

export function AssistantMission({ mission, onComplete }: RendererProps<'assistant'>) {
  const { t, l10n } = useT();
  const [asked, setAsked] = useState(false);
  return (
    <div>
      <p><strong>{l10n(mission.config.task)}</strong></p>
      <AssistantChat starterPrompts={mission.config.starterPrompts} onAnswered={() => setAsked(true)} />
      <button type="button" className="button" disabled={!asked} onClick={() => onComplete({})}>{t('assistant.done')}</button>
      {!asked && <p className="muted small">{t('assistant.askFirst')}</p>}
    </div>
  );
}
