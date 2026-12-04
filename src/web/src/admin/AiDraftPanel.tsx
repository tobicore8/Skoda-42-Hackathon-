// AI mission builder (#41): pick one source sentence (or type a fact), get a draft mission in EN and CS.
// The caller receives a draft for review. Generating it never saves or publishes a mission.
import { useEffect, useState } from 'react';
import type { Mission } from '../../../shared/types';
import { draftMission, fetchSources, type DraftSource } from '../api';
import { useT } from '../i18n';

const DRAFT_TYPES = ['quiz', 'article', 'action'] as const;
type DraftType = (typeof DRAFT_TYPES)[number];

/** Prefers the first full statement over a short heading fragment when picking a default key sentence (#136). */
export function defaultSentenceIndex(sentences: string[]): number {
  const full = sentences.findIndex((s) => {
    const trimmed = s.trim();
    return /[.!]$/.test(trimmed) && !/[?:]$/.test(trimmed) && trimmed.split(/\s+/).length >= 5;
  });
  if (full >= 0) return full;
  const long = sentences.findIndex((s) => {
    const trimmed = s.trim();
    return trimmed.split(/\s+/).length >= 5 && !/[?:]$/.test(trimmed);
  });
  return long >= 0 ? long : 0;
}

export function AiDraftPanel({ onDraft, initialFact }: { onDraft: (mission: Mission) => void; initialFact?: string }) {
  const { t } = useT();
  const fromTopic = initialFact !== undefined;
  const [sources, setSources] = useState<DraftSource[] | null>(null);
  const [sourceId, setSourceId] = useState('');
  const [sentence, setSentence] = useState(0);
  const [fact, setFact] = useState(initialFact ?? '');
  const [type, setType] = useState<DraftType>('quiz');
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | 'invalid' | 'limited'>('idle');

  useEffect(() => {
    if (fromTopic) return;
    fetchSources().then((list) => {
      setSources(list);
      setSourceId(list[0]?.id ?? '');
      setSentence(defaultSentenceIndex(list[0]?.sentences ?? []));
    }).catch(() => setState('failed'));
  }, [fromTopic]);

  const source = sources?.find((s) => s.id === sourceId);
  const trimmedFact = fact.trim();
  const useFact = trimmedFact.length > 0;
  const canDraftFact = trimmedFact.length >= 10 && (!fromTopic || trimmedFact !== initialFact.trim());

  async function draft() {
    setState('busy');
    try {
      const input = useFact ? { fact: trimmedFact } : { sentenceIndex: sentence };
      onDraft(await draftMission({ ...(source ? { sourceId } : {}), type, ...input }));
      setFact('');
      setState('idle');
    } catch (error) {
      const status = (error as { status?: number }).status;
      setState(status === 400 ? 'invalid' : status === 429 ? 'limited' : 'failed');
    }
  }

  return (
    <fieldset className="ai-draft">
      <legend>{t('admin.aiTitle')}</legend>
      {sources?.length === 0 && <p className="muted">{t('admin.aiNoSources')}</p>}
      {source && (
        <>
          <label className="line">{t('admin.aiSource')}
            <select value={sourceId} onChange={(e) => {
              const nextId = e.target.value;
              setSourceId(nextId);
              const next = sources?.find((s) => s.id === nextId);
              setSentence(defaultSentenceIndex(next?.sentences ?? []));
            }}>
              {sources!.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <label className="line">{t('admin.aiSentence')}
            <select value={sentence} disabled={useFact} onChange={(e) => setSentence(Number(e.target.value))}>
              {source.sentences.map((s, i) => <option key={i} value={i}>{s.length > 90 ? `${s.slice(0, 90)}…` : s}</option>)}
            </select>
          </label>
        </>
      )}
      {(fromTopic || source) && (
        <>
          <label className="line">{t(fromTopic ? 'admin.aiTopicFact' : 'admin.aiFact')}
            <textarea autoFocus={fromTopic} rows={2} maxLength={300} aria-describedby="ai-fact-hint" value={fact} onChange={(e) => setFact(e.target.value)} />
          </label>
          <p id="ai-fact-hint" className="muted">{t(fromTopic ? 'admin.aiTopicHint' : 'admin.aiFactHint')}</p>
          <div className="row">
            <select aria-label={t('admin.type')} value={type} onChange={(e) => setType(e.target.value as DraftType)}>
              {DRAFT_TYPES.map((d) => <option key={d} value={d}>{t(`admin.aiType.${d}`)}</option>)}
            </select>
            <button type="button" className="button small" disabled={state === 'busy' || ((fromTopic || useFact) && !canDraftFact)} onClick={draft}>
              {t(state === 'busy' ? 'admin.aiDrafting' : 'admin.aiDraft')}
            </button>
          </div>
        </>
      )}
      {state === 'failed' && <p className="error" role="alert">{t('admin.aiFailed')}</p>}
      {state === 'invalid' && <p className="error" role="alert">{t('admin.aiInvalid')}</p>}
      {state === 'limited' && <p className="error" role="alert">{t('admin.aiLimited')}</p>}
    </fieldset>
  );
}
