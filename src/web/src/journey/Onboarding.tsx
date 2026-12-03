// Onboarding questions: experience and work environment. The answers filter the path (engine/audience.ts).
import { useState, type FormEvent } from 'react';
import type { Progress } from '../../../shared/types';
import { useT, type MessageKey } from '../i18n';

type Profile = Progress['profile'];

const QUESTIONS: { field: keyof Profile; title: MessageKey; options: { value: string; label: MessageKey }[] }[] = [
  { field: 'experience', title: 'onboarding.experience', options: [
    { value: 'first', label: 'onboarding.first' }, { value: 'experienced', label: 'onboarding.experienced' }] },
  { field: 'environment', title: 'onboarding.environment', options: [
    { value: 'office', label: 'onboarding.office' }, { value: 'production', label: 'onboarding.production' }] },
];

export function Onboarding({ initial, onSave, onCancel }: {
  initial: Profile;
  onSave: (profile: Profile) => Promise<void>;
  onCancel?: () => void;
}) {
  const { t } = useT();
  const [profile, setProfile] = useState<Profile>(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      await onSave(profile);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <form className="onboarding" onSubmit={submit}>
      <h2>{t('onboarding.title')}</h2>
      {QUESTIONS.map((q) => (
        <fieldset key={q.field}>
          <legend>{t(q.title)}</legend>
          {q.options.map((o) => (
            <label key={o.value} className="check">
              <input
                type="radio"
                name={q.field}
                value={o.value}
                checked={profile[q.field] === o.value}
                onChange={() => setProfile({ ...profile, [q.field]: o.value })}
              />
              {t(o.label)}
            </label>
          ))}
        </fieldset>
      ))}
      {failed && <p className="error" role="alert">{t('onboarding.failed')}</p>}
      <div className="row">
        <button type="submit" className="button" disabled={busy}>{t('onboarding.save')}</button>
        {onCancel && <button type="button" className="button secondary" onClick={onCancel}>{t('runner.close')}</button>}
      </div>
    </form>
  );
}
