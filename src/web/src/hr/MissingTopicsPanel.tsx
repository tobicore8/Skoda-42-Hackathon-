// Missing topics (#79): what leaders asked the assistant and the material could not answer.
// onCreate is where the AI mission builder (#41) plugs in: it gets the topic to prefill. Without it, no button.
import { useEffect, useState } from 'react';
import type { MissingTopic } from '../../../server/missingTopics';
import { fetchMissingTopics } from '../api';
import { useT } from '../i18n';

export function MissingTopicsPanel({ onCreate }: { onCreate?: (topic: string) => void }) {
  const { t, locale } = useT();
  const [topics, setTopics] = useState<MissingTopic[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchMissingTopics().then(setTopics).catch(() => setFailed(true));
  }, []);

  return (
    <section className="missing-topics" aria-labelledby="missing-topics-title">
      <h2 id="missing-topics-title">{t('missingTopics.title')}</h2>
      <p className="muted">{t('missingTopics.intro')}</p>
      {failed && <p className="error" role="alert">{t('missingTopics.failed')}</p>}
      {topics?.length === 0 && <p>{t('missingTopics.empty')}</p>}
      {!!topics?.length && (
        <ul className="missing-topics-list">
          {topics.map(({ topic, count, lastAsked }) => (
            <li key={topic}>
              <div>
                <strong>{topic}</strong>
                <span className="muted">
                  {t('missingTopics.asked').replace('{n}', String(count)).replace('{date}', new Date(lastAsked).toLocaleDateString(locale))}
                </span>
              </div>
              {onCreate && (
                <button type="button" className="button small" onClick={() => onCreate(topic)}>{t('missingTopics.create')}</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
