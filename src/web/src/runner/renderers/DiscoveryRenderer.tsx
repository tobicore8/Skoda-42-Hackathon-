import { useState, type FormEvent } from 'react';
import { useT } from '../../i18n';
import { HINT_SCORE, isAccepted } from '../discovery';
import type { RendererProps } from '../pick';

const SAFE_LINK = /^(https?:\/\/|\/)/;

/** The leader types where to find something. Using the hint lowers the score, so the XP is lower too. */
export function DiscoveryRenderer({ mission, onComplete }: RendererProps<'discovery'>) {
  const { t, l10n } = useT();
  const { question, hint, accepted, link } = mission.config;
  const [answer, setAnswer] = useState('');
  const [hintUsed, setHintUsed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [correct, setCorrect] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (correct) return;
    if (isAccepted(answer, accepted)) {
      setCorrect(true);
      setWrong(false);
    } else setWrong(true);
  }

  return (
    <form className="discovery" onSubmit={submit}>
      <p>{l10n(question)}</p>
      {link && SAFE_LINK.test(link) && <a href={link} target="_blank" rel="noreferrer">{t('discovery.link')}</a>}
      <label>
        {t('discovery.answer')}
        <input value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={correct} autoComplete="off" />
      </label>
      {!hintUsed && !correct && (
        <button type="button" className="button secondary small" onClick={() => setHintUsed(true)}>{t('discovery.hintButton')}</button>
      )}
      {hintUsed && <p className="notice">{l10n(hint)}</p>}
      {wrong && <p className="error" role="alert">{t('discovery.wrong')}</p>}
      {correct
        ? (
          <>
            <p className="notice" role="status">{t(hintUsed ? 'discovery.correctHint' : 'discovery.correct')}</p>
            <button type="button" className="button" onClick={() => onComplete({ score: hintUsed ? HINT_SCORE : 1 })}>{t('action.done')}</button>
          </>
        )
        : <button type="submit" className="button" disabled={!answer.trim()}>{t('discovery.check')}</button>}
    </form>
  );
}
