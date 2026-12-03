// HR sets a leader's experience and work environment (#19). The path is filtered by it (engine/audience.ts).
// Leaders are not asked: the profile comes with their account.
import { useState, type FormEvent } from 'react';
import type { Progress } from '../../../shared/types';
import { useT, type MessageKey } from '../i18n';

type Profile = Progress['profile'];

const QUESTIONS: { field: keyof Profile; title: MessageKey; options: { value: string; label: MessageKey }[] }[] = [
  { field: 'experience', title: 'profile.experience', options: [
    { value: 'first', label: 'profile.first' }, { value: 'experienced', label: 'profile.experienced' }] },
  { field: 'environment', title: 'profile.environment', options: [
    { value: 'office', label: 'profile.office' }, { value: 'production', label: 'profile.production' }] },
];

export function ProfileForm({ initial, onSave }: { initial: Profile; onSave: (profile: Profile) => Promise<void> }) {
  const { t } = useT();
  const [profile, setProfile] = useState<Profile>(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    setSaved(false);
    try {
      await onSave(profile);
      setSaved(true);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <form className="profile-form" onSubmit={submit}>
      <h2>{t('profile.title')}</h2>
      <p className="muted">{t('profile.hint')}</p>
      {QUESTIONS.map((q) => (
        <fieldset key={q.field}>
          <legend>{t(q.title)}</legend>
          {q.options.map((o) => (
            <label key={o.value} className="check">
              <input
                type="radio"
                name={`profile-${q.field}`}
                value={o.value}
                checked={profile[q.field] === o.value}
                onChange={() => setProfile({ ...profile, [q.field]: o.value })}
              />
              {t(o.label)}
            </label>
          ))}
        </fieldset>
      ))}
      {failed && <p className="error" role="alert">{t('profile.failed')}</p>}
      {saved && <p role="status">{t('profile.saved')}</p>}
      <div className="row">
        <button type="submit" className="button" disabled={busy}>{t('profile.save')}</button>
      </div>
    </form>
  );
}
