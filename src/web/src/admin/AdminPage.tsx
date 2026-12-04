// Admin view: tree of levels and missions, mission form, live validation, preview and save.
import { useEffect, useMemo, useRef, useState } from 'react';
import { JourneySchema } from '../../../shared/schemas';
import type { Journey, Mission, MissionType, L10n } from '../../../shared/types';
import { createJourney, fetchJourney, fetchJourneys, saveJourney } from '../api';
import { LoadingBar, Skeleton, SuccessCheck } from '../components/Motion';
import { useT } from '../i18n';
import { MissionRunner } from '../runner/MissionRunner';
import { AiDraftPanel } from './AiDraftPanel';
import { MissionForm } from './MissionForm';
import {
  addMission, listOf, locate, MISSION_TYPES, moveLevel, moveTo, moveWithin, removeMission, templateFor, toggleHidden, uniqueId, updateMission,
  type Where,
} from './journeyEdit';

type Saved = 'idle' | 'saving' | 'saved' | 'failed';

export function AdminPage({ onBack, initialFact, draftOnly = false }: {
  onBack: () => void;
  initialFact?: string;
  draftOnly?: boolean;
}) {
  if (draftOnly) return <DraftReview onBack={onBack} initialFact={initialFact} />;
  return <JourneyEditor onBack={onBack} initialFact={initialFact} />;
}

function DraftReview({ onBack, initialFact }: { onBack: () => void; initialFact?: string }) {
  const { t } = useT();
  const [draft, setDraft] = useState<Mission | null>(null);

  return (
    <section className="admin">
      <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>
      <h2>{t('admin.title')}</h2>
      <p className="notice">{t('admin.hrDraftReview')}</p>
      <AiDraftPanel initialFact={initialFact} onDraft={setDraft} />
      {draft && <MissionForm mission={draft} others={[]} onChange={setDraft} canPublish={false} />}
    </section>
  );
}

function JourneyEditor({ onBack, initialFact }: { onBack: () => void; initialFact?: string }) {
  const { t, l10n } = useT();
  const [journeys, setJourneys] = useState<{ id: string; title?: L10n }[]>([]);
  const [original, setOriginal] = useState<Journey | null>(null);
  const [draft, setDraft] = useState<Journey | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [newType, setNewType] = useState<MissionType>('article');
  const [newWhere, setNewWhere] = useState('0:lessons');
  const [saved, setSaved] = useState<Saved>('idle');
  const [loadFailed, setLoadFailed] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  const revealEditor = () => {
    requestAnimationFrame(() => {
      const el = editorRef.current;
      if (!el) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      el.focus({ preventScroll: true });
    });
  };

  const open = (id: string) => {
    setSelected(null);
    setPreviewing(false);
    setSaved('idle');
    fetchJourney(id).then((j) => { setOriginal(j); setDraft(j); }).catch(() => setLoadFailed(true));
  };
  useEffect(() => {
    fetchJourneys().then((list) => { setJourneys(list); if (list[0]) open(list[0].id); }).catch(() => setLoadFailed(true));
  }, []);

  const problems = useMemo(() => {
    if (!draft) return [];
    const result = JourneySchema.safeParse(draft);
    return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.') || 'journey'}: ${i.message}`);
  }, [draft]);
  const changed = JSON.stringify(draft) !== JSON.stringify(original);

  if (loadFailed) return <p className="error" role="alert">{t('error.network')}</p>;
  if (!draft) return <Skeleton lines={3} cards={4} />;

  const edit = (next: Journey) => { setDraft(next); setSaved('idle'); };
  const mission = (id: string) => draft.missions.find((m) => m.id === id);
  const current = selected ? mission(selected) : undefined;
  const places: { key: string; where: Where; label: string }[] = draft.levels.flatMap((level, i) =>
    (['lessons', 'test'] as const).map((list) => ({
      key: `${i}:${list}`, where: { level: i, list }, label: `${l10n(level.title)} · ${t(list === 'lessons' ? 'admin.lessons' : 'admin.test')}`,
    })));

  async function save() {
    setSaved('saving');
    try {
      const result = await saveJourney(draft!);
      setOriginal(result);
      setDraft(result);
      setSaved('saved');
    } catch {
      setSaved('failed');
    }
  }

  async function newJourney() {
    const id = window.prompt(t('admin.newJourneyPrompt'))?.trim();
    if (!id) return;
    const first = templateFor('article', 'welcome');
    const created: Journey = {
      id, title: { en: id, cs: id },
      levels: [{ id: 'level-1', title: { en: 'Level 1', cs: 'Úroveň 1' }, missionIds: ['welcome'], finalTest: { missionIds: ['welcome-test'], passScore: 0.7, onFail: 'retry' } }],
      missions: [first, templateFor('quiz', 'welcome-test')],
    };
    try {
      await createJourney(created);
      setJourneys([...journeys, { id, title: created.title }]);
      open(id);
    } catch {
      setSaved('failed');
    }
  }

  const row = (id: string, where: Where, index: number, count: number) => {
    const m = mission(id);
    if (!m) return null;
    const here = places.findIndex((p) => p.where.level === where.level && p.where.list === where.list);
    return (
      <li key={id} className={`admin-row${selected === id ? ' selected' : ''}${m.hidden ? ' is-hidden' : ''}`}>
        <button type="button" className="link" onClick={() => { setSelected(id); setPreviewing(false); }}>
          {l10n(m.title)} <span className="muted">({t(`missionType.${m.type}`)}{m.hidden ? `, ${t('admin.hidden')}` : ''}{m.status === 'draft' ? `, ${t('admin.draft')}` : ''})</span>
        </button>
        <span className="row">
          <button type="button" className="button secondary small" aria-label={t('admin.up')} disabled={index === 0} onClick={() => edit(moveWithin(draft, where, index, -1))}>↑</button>
          <button type="button" className="button secondary small" aria-label={t('admin.down')} disabled={index === count - 1} onClick={() => edit(moveWithin(draft, where, index, 1))}>↓</button>
          <select aria-label={t('admin.moveTo')} value={places[here]?.key} onChange={(e) => edit(moveTo(draft, id, places.find((p) => p.key === e.target.value)!.where))}>
            {places.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
          <button type="button" className="button secondary small" onClick={() => edit(toggleHidden(draft, id))}>{t(m.hidden ? 'admin.show' : 'admin.hide')}</button>
          <button
            type="button"
            className="button secondary small"
            onClick={() => { if (window.confirm(t('admin.confirmRemove'))) { edit(removeMission(draft, id)); if (selected === id) setSelected(null); } }}
          >{t('admin.remove')}</button>
        </span>
      </li>
    );
  };

  return (
    <section className="admin">
      <div className="row">
        <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>
        <select aria-label={t('admin.journey')} value={draft.id} onChange={(e) => open(e.target.value)}>
          {journeys.map((j) => <option key={j.id} value={j.id}>{j.title ? l10n(j.title) : j.id}</option>)}
        </select>
        <button type="button" className="button secondary small" onClick={newJourney}>{t('admin.newJourney')}</button>
      </div>
      <h2>{t('admin.title')}</h2>

      <div className="admin-layout">
        <div>
          {draft.levels.map((level, li) => (
            <div key={level.id} className="admin-level">
              <h3 className="row">
                {l10n(level.title)}
                <button type="button" className="button secondary small" aria-label={t('admin.levelUp')} disabled={li === 0} onClick={() => edit(moveLevel(draft, li, -1))}>↑</button>
                <button type="button" className="button secondary small" aria-label={t('admin.levelDown')} disabled={li === draft.levels.length - 1} onClick={() => edit(moveLevel(draft, li, 1))}>↓</button>
              </h3>
              {(['lessons', 'test'] as const).map((list) => {
                const where = { level: li, list };
                const ids = listOf(draft, where);
                return (
                  <div key={list}>
                    <h4>{t(list === 'lessons' ? 'admin.lessons' : 'admin.test')}</h4>
                    <ol className="admin-list">{ids.map((id, i) => row(id, where, i, ids.length))}</ol>
                  </div>
                );
              })}
            </div>
          ))}
          <div className="row add-row">
            <select aria-label={t('admin.type')} value={newType} onChange={(e) => setNewType(e.target.value as MissionType)}>
              {MISSION_TYPES.map((type) => <option key={type} value={type}>{t(`missionType.${type}`)}</option>)}
            </select>
            <select aria-label={t('admin.moveTo')} value={newWhere} onChange={(e) => setNewWhere(e.target.value)}>
              {places.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
            <button
              type="button"
              className="button small"
              onClick={() => {
                const id = uniqueId(draft, `new-${newType}`);
                edit(addMission(draft, templateFor(newType, id), places.find((p) => p.key === newWhere)!.where));
                setSelected(id);
                setPreviewing(false);
                revealEditor();
              }}
            >{t('admin.add')}</button>
          </div>
          <AiDraftPanel
            initialFact={initialFact}
            onDraft={(m) => {
              const id = uniqueId(draft, m.id);
              edit(addMission(draft, { ...m, id }, places.find((p) => p.key === newWhere)!.where));
              setSelected(id);
              setPreviewing(false);
              revealEditor();
            }}
          />
        </div>

        <div ref={editorRef} tabIndex={-1}>
          {current && !previewing && (
            <>
              <div className="row">
                <button type="button" className="button secondary small" onClick={() => setPreviewing(true)}>{t('admin.preview')}</button>
                <span className="muted">{(() => { const w = locate(draft, current.id); return w ? places.find((p) => p.key === `${w.level}:${w.list}`)?.label : t('admin.notPlaced'); })()}</span>
              </div>
              <MissionForm
                mission={current}
                others={draft.missions.filter((m) => m.id !== current.id)}
                onChange={(next: Mission) => { edit(updateMission(draft, current.id, next)); setSelected(next.id); }}
              />
            </>
          )}
          {current && previewing && (
            <>
              <p className="notice">{t('admin.previewNote')}</p>
              <MissionRunner key={current.id} mission={current} journeyId={draft.id} onClose={() => setPreviewing(false)} onComplete={async () => setPreviewing(false)} />
            </>
          )}
          {!current && <p className="muted">{t('admin.pick')}</p>}
        </div>
      </div>

      <div className="admin-footer">
        {problems.length > 0 && (
          <div role="alert" className="error">
            <strong>{t('admin.problems')}</strong>
            <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        {problems.length === 0 && <p className="muted">{t('admin.valid')}</p>}
        {saved === 'saving' && <LoadingBar label={t('motion.saving')} />}
        {saved === 'saved' && <p role="status"><SuccessCheck>{t('admin.saved')}</SuccessCheck></p>}
        {saved === 'failed' && <p className="error" role="alert">{t('admin.saveFailed')}</p>}
        <button type="button" className="button" disabled={problems.length > 0 || !changed || saved === 'saving'} onClick={save}>{t('admin.save')}</button>
      </div>
    </section>
  );
}
