// Generic editor for a mission's config. The fields come from the shape of the value itself, so every
// mission type gets a form without extra code. English and Czech texts sit side by side.
import { useT } from '../i18n';

type Json = unknown;
type Setter = (value: Json) => void;

const isRecord = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isL10n = (v: Json): v is { en: string; cs: string } => isRecord(v) && typeof v.en === 'string' && typeof v.cs === 'string' && Object.keys(v).length === 2;

/** Fields with a fixed set of values. */
const CHOICES: Record<string, string[]> = {
  proof: ['checkbox', 'note'],
  variant: ['match', 'sort'],
  withRole: ['hrbp', 'mentor', 'manager', 'peer'],
  verify: ['qr', 'code'],
};

/** What a new list entry looks like, by field name. */
const L = { en: '', cs: '' };
const NEW_ITEM: Record<string, Json> = {
  accepted: '',
  starterPrompts: L,
  talkingPoints: L,
  options: L,
  questions: { q: L, options: [L, L], correct: 0, explain: L },
  items: { id: '', label: L },
  targets: { id: '', label: L },
};

/** Optional fields that can be added and removed. */
const OPTIONAL: Record<string, Json> = { transcript: L, link: '', targets: [] };

export function ConfigEditor({ value, onChange }: { value: Record<string, Json>; onChange: (v: Record<string, Json>) => void }) {
  return <Fields value={value} onChange={onChange} />;
}

function Fields({ value, onChange }: { value: Record<string, Json>; onChange: (v: Record<string, Json>) => void }) {
  const { t } = useT();
  const missing = Object.keys(OPTIONAL).filter((k) => !(k in value) && isOptionalFor(value, k));
  return (
    <div className="fields">
      {Object.entries(value).map(([key, v]) => (
        <div key={key} className="field">
          <Field name={key} value={v} onChange={(next) => onChange({ ...value, [key]: next })} />
          {key in OPTIONAL && (
            <button type="button" className="button secondary small" onClick={() => { const { [key]: _gone, ...rest } = value; onChange(rest); }}>
              {t('admin.remove')} {key}
            </button>
          )}
        </div>
      ))}
      {missing.map((k) => (
        <button key={k} type="button" className="button secondary small" onClick={() => onChange({ ...value, [k]: OPTIONAL[k] })}>
          + {k}
        </button>
      ))}
    </div>
  );
}

/** transcript belongs to video and podcast, link to discovery, targets to minigame. */
function isOptionalFor(value: Record<string, Json>, key: string): boolean {
  if (key === 'transcript') return 'src' in value;
  if (key === 'link') return 'accepted' in value;
  return key === 'targets' && 'items' in value;
}

function Field({ name, value, onChange }: { name: string; value: Json; onChange: Setter }) {
  const { t } = useT();
  if (isL10n(value)) {
    return (
      <fieldset className="l10n">
        <legend>{name}</legend>
        {(['en', 'cs'] as const).map((lang) => (
          <label key={lang}>
            <span lang={lang}>{lang.toUpperCase()}</span>
            <textarea rows={2} value={value[lang]} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} />
          </label>
        ))}
      </fieldset>
    );
  }
  if (typeof value === 'string' && name in CHOICES) {
    return (
      <label className="line">
        {name}
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {CHOICES[name].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
    );
  }
  if (typeof value === 'string') {
    return <label className="line">{name}<input value={value} onChange={(e) => onChange(e.target.value)} /></label>;
  }
  if (typeof value === 'number') {
    return <label className="line">{name}<input type="number" step="any" value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
  }
  if (typeof value === 'boolean') {
    return <label className="check"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} /> {name}</label>;
  }
  if (Array.isArray(value)) {
    const blank = NEW_ITEM[name] ?? (typeof value[0] === 'string' ? '' : value[0]);
    return (
      <fieldset>
        <legend>{name}</legend>
        {value.map((item, i) => (
          <div key={i} className="list-item">
            <Field name={`${name} ${i + 1}`} value={item} onChange={(next) => onChange(value.map((x, j) => (j === i ? next : x)))} />
            <button type="button" className="button secondary small" onClick={() => onChange(value.filter((_, j) => j !== i))}>{t('admin.remove')}</button>
          </div>
        ))}
        <button type="button" className="button secondary small" onClick={() => onChange([...value, structuredClone(blank)])}>+ {name}</button>
      </fieldset>
    );
  }
  if (isRecord(value)) {
    return (
      <fieldset>
        <legend>{name}</legend>
        <Fields value={value} onChange={onChange} />
      </fieldset>
    );
  }
  return null;
}
