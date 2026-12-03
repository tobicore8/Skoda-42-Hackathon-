// HR sets a leader's experience and work environment (#19). The path is filtered by it (engine/audience.ts).
// Leaders are not asked: the profile comes with their account.
import { useRef, useState, type FormEvent } from 'react';
import type { Progress } from '../../../shared/types';
import { useT, type MessageKey } from '../i18n';
import { triggerParticleBurst, usePrefersReducedMotion } from './hrMotion';

type Profile = Progress['profile'];

const QUESTIONS: { field: keyof Profile; title: MessageKey; options: { value: string; label: MessageKey }[] }[] = [
  { field: 'experience', title: 'profile.experience', options: [
    { value: 'first', label: 'profile.first' }, { value: 'experienced', label: 'profile.experienced' }] },
  { field: 'environment', title: 'profile.environment', options: [
    { value: 'office', label: 'profile.office' }, { value: 'production', label: 'profile.production' }] },
];

export function ProfileForm({ initial, onSave }: { initial: Profile; onSave: (profile: Profile) => Promise<void> }) {
  const { t } = useT();
  const reducedMotion = usePrefersReducedMotion();
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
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
      triggerParticleBurst(submitBtnRef.current, reducedMotion);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <form className="hr-profile-form" onSubmit={submit}>
      <div className="hr-profile-head">
        <h3>{t('profile.title')}</h3>
        <p className="muted">{t('profile.hint')}</p>
      </div>
      {QUESTIONS.map((q) => (
        <fieldset key={q.field} className="hr-profile-fieldset">
          <legend>{t(q.title)}</legend>
          <div className="hr-radio-grid">
            {q.options.map((o) => {
              const checked = profile[q.field] === o.value;
              return (
                <label key={o.value} className={`hr-radio-card${checked ? ' is-checked' : ''}`}>
                  <input
                    type="radio"
                    name={`profile-${q.field}`}
                    value={o.value}
                    checked={checked}
                    onChange={() => {
                      setProfile({ ...profile, [q.field]: o.value });
                      setSaved(false);
                      setFailed(false);
                    }}
                  />
                  <span>{t(o.label)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {failed && (
        <p className="hr-alert-banner" role="alert" style={{ marginBottom: 0 }}>
          {t('profile.failed')}
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
        <button ref={submitBtnRef} type="submit" className="hr-btn-primary" disabled={busy}>
          {t('profile.save')}
        </button>
        {saved && (
          <span className="hr-status-pill is-finished" role="status">
            <span className="hr-status-dot" aria-hidden="true" />
            <span>{t('profile.saved')}</span>
          </span>
        )}
      </div>
    </form>
  );
}
