// Ask a question, see the answer and its source. Used by the panel, the assistant mission and quiz help (#42).
import { useEffect, useId, useState, type FormEvent } from 'react';
import type { AssistantAnswer } from '../../../server/assistant';
import type { L10n } from '../../../shared/types';
import { askAssistant } from '../api';
import { Illustration } from '../components/Illustration';
import { Typing } from '../components/Motion';
import { useT, type MessageKey } from '../i18n';
import { askBody } from './askBody';
import { assistantScreen } from './screen';
import { SourceList } from '../runner/SourceList';

interface Props {
  starterPrompts?: L10n[];
  /** Our own text that helps the search, e.g. the quiz question. Never the answer options. */
  context?: string;
  onAnswered?: (answer: AssistantAnswer) => void;
}

const BADGE: Record<AssistantAnswer['mode'], MessageKey> = {
  llm: 'assistant.ai',
  retrieval: 'assistant.retrieval',
  none: 'assistant.noAnswer',
};

export function AssistantChat({ starterPrompts = [], context, onAnswered }: Props) {
  const { t, l10n, locale } = useT();
  const inputId = useId(); // quiz help and the page panel can be on screen together
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  async function ask(text: string) {
    if (!text.trim() || loading) return;
    setQuestion(text);
    setLoading(true);
    setError(null);
    try {
      const result = await askAssistant(askBody(text, locale, context, assistantScreen()));
      setAnswer(result);
      onAnswered?.(result);
    } catch (err) {
      setError((err as { status?: number }).status === 429 ? 'assistant.rateLimited' : 'error.network');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="assistant">
      {starterPrompts.length > 0 && (
        <div className="chips">
          {starterPrompts.map((p) => (
            <button key={p.en} type="button" className="chip" disabled={loading} onClick={() => ask(l10n(p))}>{l10n(p)}</button>
          ))}
        </div>
      )}
      <form className="assistant-form" onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(question); }}>
        <label className="visually-hidden" htmlFor={inputId}>{t('assistant.placeholder')}</label>
        <input
          id={inputId}
          value={question}
          maxLength={500}
          placeholder={t('assistant.placeholder')}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" className="button small" disabled={loading || !question.trim()}>{t('assistant.send')}</button>
      </form>
      {loading && <Typing label={t('assistant.thinking')} />}
      {error && <p className="error" role="alert">{t(error)}</p>}
      {answer && !loading && (
        <div className={`answer ${answer.mode} expand-in`} aria-live="polite">
          <div className="answer-head">
            <span className="assistant-avatar" aria-hidden="true">✦</span>
            <span className="badge">{t(BADGE[answer.mode])}</span>
          </div>
          {answer.mode === 'none' && <Illustration name="empty-answer" className="illustration illustration-empty" />}
          {answer.answer && <p className="answer-text">{answer.answer}</p>}
          {answer.fromScreen && <p className="small muted">{t('assistant.fromScreen')}</p>}
          {answer.mode === 'retrieval' && locale === 'cs' && <p className="muted small">{t('assistant.englishSource')}</p>}
          <SourceList ids={answer.sources.map((s) => s.id)} />
          {answer.related.length > 0 && (
            <p className="small muted">{t('assistant.related')}: {answer.related.map((s) => s.label).join(', ')}</p>
          )}
        </div>
      )}
    </div>
  );
}

/** Collapsible panel with the assistant, shown on the start and journey pages. */
const OPEN_EVENT = 'assistant:open';

/** Opens the assistant panel from anywhere, e.g. the game bar. */
export const openAssistant = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function AssistantPanel() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);
  // Open, it floats above the page as a drawer, so it works from any scroll position.
  return (
    <aside className={`card assistant-panel${open ? ' is-open' : ''}`}>
      <button type="button" className="button secondary small" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t(open ? 'assistant.close' : 'assistant.open')}
      </button>
      {open && <div className="expand-in"><AssistantChat /></div>}
    </aside>
  );
}
