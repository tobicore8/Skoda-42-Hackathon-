import { useEffect, useRef, useState } from 'react';
import { fetchNote, saveNote } from '../../api';
import { useT, type MessageKey } from '../../i18n';
import { useJourneyId } from '../context';
import type { RendererProps } from '../pick';

const ACTION_NOTE_MIN_CHARS = 10; // keep in step with the server

/** Text box that is saved privately on the server before the mission completes. */
function NoteForm({ missionId, minChars, label, submitKey, onSaved }: {
  missionId: string; minChars: number; label: string; submitKey: MessageKey; onSaved: () => void;
}) {
  const { t } = useT();
  const journeyId = useJourneyId();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const submitted = useRef(false);

  useEffect(() => {
    fetchNote(journeyId, missionId).then((n) => setText((current) => current || n.text)).catch(() => undefined);
  }, [journeyId, missionId]);

  const trimmed = text.trim().length;
  async function submit() {
    if (submitted.current) return;
    submitted.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await saveNote(journeyId, missionId, text.trim());
      onSaved();
    } catch {
      submitted.current = false;
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="note-form">
      <label>
        {label}
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className="muted" aria-live="polite">
        {t('note.count').replace('{n}', String(trimmed)).replace('{min}', String(minChars))}
      </p>
      <p className="muted">{t('note.private')}</p>
      {failed && <p className="error" role="alert">{t('note.saveFailed')}</p>}
      <button type="button" className="button" disabled={busy || trimmed < minChars} onClick={submit}>{t(submitKey)}</button>
    </div>
  );
}

export function ReflectRenderer({ mission, onComplete }: RendererProps<'reflect'>) {
  const { l10n } = useT();
  return (
    <NoteForm
      missionId={mission.id}
      minChars={mission.config.minChars}
      label={l10n(mission.config.prompt)}
      submitKey="note.submit"
      onSaved={() => onComplete({})}
    />
  );
}

export function ActionRenderer({ mission, onComplete }: RendererProps<'action'>) {
  const { t, l10n } = useT();
  const [checked, setChecked] = useState(false);
  return (
    <div className="action">
      <p>{l10n(mission.config.instruction)}</p>
      {mission.config.proof === 'note' ? (
        <NoteForm
          missionId={mission.id}
          minChars={ACTION_NOTE_MIN_CHARS}
          label={t('action.noteLabel')}
          submitKey="action.done"
          onSaved={() => onComplete({})}
        />
      ) : (
        <>
          <label className="check">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} /> {t('action.checkbox')}
          </label>
          <button type="button" className="button" disabled={!checked} onClick={() => onComplete({})}>{t('action.done')}</button>
        </>
      )}
    </div>
  );
}
