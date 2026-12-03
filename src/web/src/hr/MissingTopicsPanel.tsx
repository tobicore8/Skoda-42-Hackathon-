// Missing topics (#79): what leaders asked the assistant and the material could not answer.
// onCreate is where the AI mission builder (#41) plugs in: it gets the topic to prefill. Without it, no button.
import { useEffect, useState } from 'react';
import type { MissingTopic } from '../../../server/missingTopics';
import { fetchMissingTopics } from '../api';
import { useT } from '../i18n';
import { formatHrDate } from './hrTypes';

export function MissingTopicsPanel({ onCreate }: { onCreate?: (topic: string) => void }) {
  const { t, locale } = useT();
  const [topics, setTopics] = useState<MissingTopic[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetchMissingTopics()
      .then((res) => { if (!ignore) setTopics(res); })
      .catch(() => { if (!ignore) setFailed(true); });
    return () => { ignore = true; };
  }, []);

  return (
    <section
      id="hr-section-topics"
      className="missing-topics"
      style={{ scrollMarginTop: '84px' }}
      aria-labelledby="missing-topics-title"
    >
      <h2 id="missing-topics-title">{t('missingTopics.title')}</h2>
      <p className="muted">{t('missingTopics.intro')}</p>
      {failed && <p className="error" role="alert">{t('missingTopics.failed')}</p>}
      {topics?.length === 0 && (
        <p className="hr-empty-calm muted" role="status">
          {t('missingTopics.empty')}
        </p>
      )}
      {!!topics?.length && (
        <ul className="missing-topics-list">
          {topics.map(({ topic, count, lastAsked }) => {
            const formattedDate = formatHrDate(lastAsked, locale, '');
            const askedSummary = t('missingTopics.asked')
              .replace('{n}', String(count))
              .replace('{date}', formattedDate);

            return (
              <li key={topic}>
                <div>
                  <strong>{topic}</strong>
                  <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {askedSummary}
                  </span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span
                    className="hr-ranked-count"
                    style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, whiteSpace: 'nowrap' }}
                    aria-hidden="true"
                  >
                    {count}×
                  </span>
                  {onCreate && (
                    <button
                      type="button"
                      className="button small"
                      onClick={() => onCreate(topic)}
                    >
                      {t('missingTopics.create')}
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
