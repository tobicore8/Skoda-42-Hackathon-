// Leader home: the ten leadership topics of the brief as cards. A topic opens its missions; the full path is one tap away.
import type { JourneyState } from '../../../engine/unlock';
import type { Journey, Mission, Topic } from '../../../shared/types';
import { useT, type MessageKey } from '../i18n';
import { TOPIC_GLYPHS, topicSummary, type TopicEntry } from './topics';
import './topics.css';

interface Props {
  journey: Journey;
  state: JourneyState;
  onOpen: (mission: Mission) => void;
  onShowPath: () => void;
  onBack: () => void;
  selected: Topic | null;
  onSelect: (topic: Topic | null) => void;
}

export function TopicDashboard({ journey, state, onOpen, onShowPath, onBack, selected, onSelect }: Props) {
  const { t } = useT();
  const topics = topicSummary(journey, state);
  const entry = topics.find((x) => x.topic === selected);
  const title = (topic: string) => t(`topic.${topic}.title` as MessageKey);
  const desc = (topic: string) => t(`topic.${topic}.desc` as MessageKey);

  if (entry) return <TopicDetail entry={entry} journey={journey} state={state} title={title(entry.topic)} desc={desc(entry.topic)} onOpen={onOpen} onBack={() => onSelect(null)} />;

  return (
    <section className="topics" aria-labelledby="topics-title">
      <header className="topics-head">
        <h2 id="topics-title"><strong>{t('topics.title')}</strong><span>{t('topics.subtitle')}</span></h2>
        <span className="row">
          <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>
          <button type="button" className="button secondary small" onClick={onShowPath}>{t('topics.showPath')}</button>
        </span>
      </header>
      <ul className="topic-grid">
        {topics.map((x) => {
          const total = x.missions.length;
          return (
            <li key={x.topic}>
              <button type="button" className={`topic-card${total ? '' : ' empty'}`} onClick={() => onSelect(x.topic)}>
                <span className="icon-badge" aria-hidden="true">{TOPIC_GLYPHS[x.topic]}</span>
                <span className="topic-text">
                  <span className="topic-title">{title(x.topic)}</span>
                  <span className="topic-desc">{desc(x.topic)}</span>
                  <span className="topic-meta">
                    {total
                      ? t(x.done === total ? 'topics.allDone' : 'topics.progress').replace('{done}', String(x.done)).replace('{total}', String(total))
                      : t('topics.none')}
                  </span>
                  {total > 0 && (
                    <span className="topic-bar" aria-hidden="true"><span style={{ width: `${(x.done / total) * 100}%` }} /></span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface DetailProps {
  entry: TopicEntry;
  journey: Journey;
  state: JourneyState;
  title: string;
  desc: string;
  onOpen: (mission: Mission) => void;
  onBack: () => void;
}

function TopicDetail({ entry, journey, state, title, desc, onOpen, onBack }: DetailProps) {
  const { t, l10n } = useT();
  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const tests = new Set(state.levels.flatMap((l) => l.test.map((m) => m.id)));

  return (
    <section className="topics" aria-labelledby="topic-title">
      <button type="button" className="button secondary small" onClick={onBack}>{t('topics.back')}</button>
      <header className="topics-head">
        <span className="icon-badge" aria-hidden="true">{TOPIC_GLYPHS[entry.topic]}</span>
        <h2 id="topic-title"><strong>{title}</strong><span>{desc}</span></h2>
      </header>
      {entry.missions.length === 0 ? <p>{t('topics.noneLong')}</p> : (
        <ul className="topic-missions">
          {entry.missions.map(({ id, status }) => {
            const m = byId.get(id)!;
            const locked = status === 'locked';
            return (
              <li key={id} className={`topic-mission ${status}`}>
                <span className="mission-state" aria-hidden="true">{status === 'done' ? '✓' : locked ? '🔒' : '▶'}</span>
                <span className="topic-text">
                  <span className="topic-title">{l10n(m.title)}</span>
                  <span className="topic-desc">{l10n(m.summary)}</span>
                  <span className="topic-meta">
                    {tests.has(id) ? `${t('path.test')} · ` : ''}
                    {t('topics.minutes').replace('{minutes}', String(m.estMinutes))} · {m.xp} XP · {t(locked ? 'status.locked' : status === 'done' ? 'status.done' : 'topics.ready')}
                  </span>
                </span>
                <button type="button" className={`button small${status === 'done' ? ' secondary' : ''}`} disabled={locked} onClick={() => onOpen(m)}>
                  {t(status === 'done' ? 'topics.again' : 'path.start')}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {entry.missions.some((m) => m.status === 'locked') && <p className="muted">{t('topics.lockedHint')}</p>}
    </section>
  );
}
