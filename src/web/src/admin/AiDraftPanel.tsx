// AI mission builder (#41): pick one source sentence (or type a fact), get a draft mission in EN and CS.
// The draft is added to the journey being edited; nothing is saved until HR reviews it and clicks Save.
import { useEffect, useState } from 'react';
import type { Mission } from '../../../shared/types';
import { draftMission, fetchSources, type DraftSource } from '../api';
import { useT } from '../i18n';

export function AiDraftPanel({ onDraft }: { onDraft: (mission: Mission) => void }) {
  const { t } = useT();
  const [sources, setSources] = useState<DraftSource[] | null>(null);
  const [sourceId, setSourceId] = useState('');
  const [sentence, setSentence] = useState(0);
  const [fact, setFact] = useState('');
  const [type, setType] = useState<'article' | 'quiz'>('quiz');
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  useEffect(() => {
    fetchSources().then((list) => { setSources(list); setSourceId(list[0]?.id ?? ''); }).catch(() => setState('failed'));
  }, []);

  const source = sources?.find((s) => s.id === sourceId);
  const useFact = fact.trim().length > 0;

  async function draft() {
    setState('busy');
    try {
      onDraft(await draftMission({ sourceId, type, ...(useFact ? { fact: fact.trim() } : { sentenceIndex: sentence }) }));
      setFact('');
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  return (
    <fieldset className="ai-draft">
      <legend>{t('admin.aiTitle')}</legend>
      {sources?.length === 0 && <p className="muted">{t('admin.aiNoSources')}</p>}
      {source && (
        <>
          <label className="line">{t('admin.aiSource')}
            <select value={sourceId} onChange={(e) => { setSourceId(e.target.value); setSentence(0); }}>
              {sources!.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <label className="line">{t('admin.aiSentence')}
            <select value={sentence} disabled={useFact} onChange={(e) => setSentence(Number(e.target.value))}>
              {source.sentences.map((s, i) => <option key={i} value={i}>{s.length > 90 ? `${s.slice(0, 90)}…` : s}</option>)}
            </select>
          </label>
          <label className="line">{t('admin.aiFact')}
            <textarea rows={2} maxLength={300} aria-describedby="ai-fact-hint" value={fact} onChange={(e) => setFact(e.target.value)} />
          </label>
          <p id="ai-fact-hint" className="muted">{t('admin.aiFactHint')}</p>
          <div className="row">
            <select aria-label={t('admin.type')} value={type} onChange={(e) => setType(e.target.value as 'article' | 'quiz')}>
              <option value="quiz">quiz</option>
              <option value="article">article</option>
            </select>
            <button type="button" className="button small" disabled={state === 'busy' || (useFact && fact.trim().length < 10)} onClick={draft}>
              {t(state === 'busy' ? 'admin.aiDrafting' : 'admin.aiDraft')}
            </button>
          </div>
        </>
      )}
      {state === 'failed' && <p className="error" role="alert">{t('admin.aiFailed')}</p>}
    </fieldset>
  );
}
