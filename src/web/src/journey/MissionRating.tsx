import { useRef, useState } from 'react';
import { postEvent } from '../api';
import { useT } from '../i18n';

export function MissionRating({ journeyId, missionId, title }: { journeyId: string; missionId: string; title: string }) {
  const { t } = useT();
  const sent = useRef(false);
  const [status, setStatus] = useState<'ready' | 'saving' | 'saved' | 'failed'>('ready');

  async function rate(rating: 1 | -1) {
    if (sent.current) return;
    sent.current = true;
    setStatus('saving');
    try {
      await postEvent({ type: 'rating', missionId, payload: { journeyId, rating } });
      setStatus('saved');
    } catch {
      sent.current = false;
      setStatus('failed');
    }
  }

  return (
    <section className="notice mission-rating" aria-label={t('rating.label')}>
      <p>{t('rating.prompt').replace('{mission}', () => title)}</p>
      {status === 'saved' ? <p role="status">{t('rating.saved')}</p> : (
        <div className="row">
          <button type="button" className="button secondary" disabled={status === 'saving'} onClick={() => void rate(1)}>
            <span aria-hidden="true">👍</span> {t('rating.up')}
          </button>
          <button type="button" className="button secondary" disabled={status === 'saving'} onClick={() => void rate(-1)}>
            <span aria-hidden="true">👎</span> {t('rating.down')}
          </button>
        </div>
      )}
      {status === 'failed' && <p className="error" role="alert">{t('rating.failed')}</p>}
    </section>
  );
}
