// Form for one mission: common fields plus the type's config, with English and Czech side by side.
import type { Mission, Topic } from '../../../shared/types';
import { TopicSchema } from '../../../shared/schemas';
import { useT } from '../i18n';
import { SourceList } from '../runner/SourceList';
import { ConfigEditor } from './ConfigEditor';

const TOPICS = TopicSchema.options as Topic[];
const toggle = <T extends string>(list: T[] | undefined, value: T): T[] =>
  list?.includes(value) ? list.filter((x) => x !== value) : [...(list ?? []), value];

/** Returns which draft banner key matches how this draft was generated (#136). */
export function draftReviewKey(mission: Mission): 'admin.mockReview' | 'admin.aiReview' | 'admin.draftNote' {
  if (mission.origin !== 'ai') return 'admin.draftNote';
  if (mission.summary.en.startsWith('Draft built without AI') || mission.summary.cs.includes('bez AI')) return 'admin.mockReview';
  return 'admin.aiReview';
}

export function MissionForm({ mission, others, onChange, canPublish = true }: {
  mission: Mission;
  others: Mission[];
  onChange: (m: Mission) => void;
  canPublish?: boolean;
}) {
  const { t } = useT();
  const set = (patch: Record<string, unknown>) => onChange({ ...mission, ...patch } as Mission);
  const audience = mission.audience ?? {};
  const setAudience = (key: 'experience' | 'environment', value: string) => {
    const next = { ...audience, [key]: toggle(audience[key] as string[] | undefined, value) };
    for (const k of ['experience', 'environment'] as const) if (!next[k]?.length) delete next[k];
    const { audience: _old, ...rest } = mission;
    onChange((Object.keys(next).length ? { ...rest, audience: next } : rest) as Mission);
  };

  return (
    <div className="mission-form">
      <p className="muted">{t('admin.type')}: <strong>{t(`missionType.${mission.type}`)}</strong></p>
      {mission.status === 'draft' && (
        <div className="notice row">
          <span>{t(draftReviewKey(mission))}</span>
          {canPublish && <button type="button" className="button small" onClick={() => set({ status: 'published' })}>{t('admin.publish')}</button>}
        </div>
      )}
      {mission.sources?.length ? <SourceList ids={mission.sources} /> : null}
      <label className="line">{t('admin.field.id')}<input value={mission.id} onChange={(e) => set({ id: e.target.value })} /></label>
      {(['title', 'summary'] as const).map((key) => (
        <fieldset key={key} className="l10n">
          <legend>{t(`admin.field.${key}`)}</legend>
          {(['en', 'cs'] as const).map((lang) => (
            <label key={lang}>
              <span lang={lang}>{lang.toUpperCase()}</span>
              <input value={mission[key][lang]} onChange={(e) => set({ [key]: { ...mission[key], [lang]: e.target.value } })} />
            </label>
          ))}
        </fieldset>
      ))}
      <div className="row">
        <label className="line">{t('admin.field.topic')}
          <select value={mission.topic} onChange={(e) => set({ topic: e.target.value })}>
            {TOPICS.map((tp) => <option key={tp} value={tp}>{tp}</option>)}
          </select>
        </label>
        <label className="line">{t('admin.field.xp')}<input type="number" min={0} value={mission.xp} onChange={(e) => set({ xp: Number(e.target.value) })} /></label>
        <label className="line">{t('admin.field.estMinutes')}<input type="number" min={1} step="any" value={mission.estMinutes} onChange={(e) => set({ estMinutes: Number(e.target.value) })} /></label>
      </div>
      <fieldset>
        <legend>{t('admin.audience')}</legend>
        {(['first', 'experienced'] as const).map((v) => (
          <label key={v} className="check"><input type="checkbox" checked={audience.experience?.includes(v) ?? false} onChange={() => setAudience('experience', v)} /> {v}</label>
        ))}
        {(['office', 'production'] as const).map((v) => (
          <label key={v} className="check"><input type="checkbox" checked={audience.environment?.includes(v) ?? false} onChange={() => setAudience('environment', v)} /> {v}</label>
        ))}
        <p className="muted">{t('admin.audienceHint')}</p>
      </fieldset>
      <fieldset>
        <legend>requires</legend>
        {others.map((o) => (
          <label key={o.id} className="check">
            <input
              type="checkbox"
              checked={mission.requires?.includes(o.id) ?? false}
              onChange={() => {
                const requires = toggle(mission.requires, o.id);
                const { requires: _old, ...rest } = mission;
                onChange((requires.length ? { ...rest, requires } : rest) as Mission);
              }}
            /> {o.id}
          </label>
        ))}
      </fieldset>
      <h3>config</h3>
      <ConfigEditor value={mission.config as Record<string, unknown>} onChange={(config) => set({ config })} />
    </div>
  );
}
