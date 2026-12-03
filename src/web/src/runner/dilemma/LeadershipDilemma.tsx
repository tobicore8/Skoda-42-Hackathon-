// "The Leadership Dilemma: Decision making". Scenario pack 'leadership-dilemma'.
// Each day three issues pop up in the office at once. The leader picks what to do first,
// sees the meters move and learns what happened to the issues that had to wait.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useT, type MessageKey } from '../../i18n';
import type { RendererProps } from '../pick';
import { DAYS, TAKEAWAYS } from './content';
import { OfficeScene, SPOT_POSITION } from './OfficeScene';
import {
  applyEffects, bestChoice, deltaLabel, METER_IDS, scoreOf, START_METERS, tally, verdict,
  type MeterId, type Meters, type Spot,
} from './rules';
import './dilemma.css';

type Phase = 'intro' | 'choose' | 'result' | 'summary';

const METER_ICON: Record<MeterId, string> = { team: '🤝', customer: '😊', delivery: '📦' };
const meterKey = (id: MeterId) => `dilemma.meter.${id}` as MessageKey;

export function LeadershipDilemma({ onComplete, saving }: RendererProps<'scenario'>) {
  const { t, l10n } = useT();
  const [phase, setPhase] = useState<Phase>('intro');
  const [dayIndex, setDayIndex] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [meters, setMeters] = useState<Meters>(START_METERS);
  const [focusSpot, setFocusSpot] = useState<Spot>();
  const cards = useRef<Partial<Record<Spot, HTMLButtonElement | null>>>({});
  const heading = useRef<HTMLHeadingElement>(null);

  const day = DAYS[dayIndex];
  const chosen = phase === 'result' ? day.choices[picks[dayIndex]] : undefined;
  const lastDay = dayIndex === DAYS.length - 1;

  // Move keyboard and screen reader focus to the new panel after every step.
  useEffect(() => { if (phase !== 'intro') heading.current?.focus(); }, [phase, dayIndex]);

  function choose(index: number) {
    setPicks((list) => [...list.slice(0, dayIndex), index]);
    setMeters((m) => applyEffects(m, day.choices[index].effects));
    setFocusSpot(undefined);
    setPhase('result');
  }

  function next() {
    if (lastDay) { setPhase('summary'); return; }
    setDayIndex((i) => i + 1);
    setPhase('choose');
  }

  function restart() {
    setPicks([]);
    setMeters(START_METERS);
    setDayIndex(0);
    setPhase('choose');
  }

  const fill = (key: MessageKey, values: Record<string, string | number>) =>
    Object.entries(values).reduce((text, [k, v]) => text.replace(`{${k}}`, String(v)), t(key));

  return (
    <div className="dilemma">
      <div className="dl-hud">
        <div className="dl-calendar" aria-label={fill('dilemma.day', { n: dayIndex + 1, total: DAYS.length })}>
          <span className="dl-calendar-top" aria-hidden="true" />
          <strong>{phase === 'summary' ? '✓' : dayIndex + 1}</strong>
          <small>{phase === 'summary' ? t('dilemma.weekDone') : l10n(day.when)}</small>
        </div>
        <ul className="dl-meters" aria-label={t('dilemma.meters')}>
          {METER_IDS.map((id) => {
            const delta = chosen?.effects[id] ?? 0;
            return (
              <li key={id} className="dl-meter">
                <span className="dl-meter-label"><span aria-hidden="true">{METER_ICON[id]}</span> {t(meterKey(id))}</span>
                <span
                  className={`dl-bar${meters[id] < 35 ? ' low' : ''}`}
                  role="img"
                  aria-label={`${t(meterKey(id))}: ${meters[id]} / 100`}
                >
                  <span style={{ transform: `scaleX(${meters[id] / 100})` }} />
                </span>
                <span className="dl-meter-value" aria-hidden="true">{meters[id]}</span>
                {delta !== 0 && (
                  <span key={`${dayIndex}-${id}`} className={`dl-delta ${delta > 0 ? 'up' : 'down'}`} aria-hidden="true">
                    {deltaLabel(delta)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="dl-scene">
        <OfficeScene />
        {(phase === 'choose' || phase === 'result') && day.issues.map((issue) => {
          const state = chosen ? (chosen.spot === issue.spot ? 'handled' : 'waiting') : 'open';
          return (
            <button
              key={`${day.id}-${issue.spot}`}
              type="button"
              className={`dl-bubble ${state}${focusSpot === issue.spot ? ' focus' : ''}`}
              style={SPOT_POSITION[issue.spot]}
              disabled={phase !== 'choose'}
              aria-label={`${l10n(issue.bubble)}: ${l10n(issue.detail)}`}
              onClick={() => { setFocusSpot(issue.spot); cards.current[issue.spot]?.focus(); }}
            >
              <span className="dl-bubble-icon" aria-hidden="true">
                {state === 'handled' ? '✅' : state === 'waiting' ? '⏳' : issue.icon}
              </span>
              <span className="dl-bubble-text">
                {state === 'open' ? l10n(issue.bubble) : t(state === 'handled' ? 'dilemma.handled' : 'dilemma.waiting')}
              </span>
            </button>
          );
        })}
        {chosen && (
          <ul key={day.id} className="dl-float" style={SPOT_POSITION[chosen.spot]} aria-hidden="true">
            {METER_IDS.filter((id) => chosen.effects[id]).map((id) => (
              <li key={id} className={(chosen.effects[id] ?? 0) > 0 ? 'up' : 'down'}>
                {deltaLabel(chosen.effects[id] ?? 0)} {METER_ICON[id]}
              </li>
            ))}
          </ul>
        )}
        {phase === 'intro' && (
          <div className="dl-overlay">
            <div className="dl-intro">
              <p>{t('dilemma.intro')}</p>
              <button type="button" className="button" onClick={() => setPhase('choose')}>{t('dilemma.start')}</button>
            </div>
          </div>
        )}
      </div>

      {phase === 'choose' && (
        <section className="dl-panel">
          <h3 ref={heading} tabIndex={-1}>{t('dilemma.choose')}</h3>
          <p>{l10n(day.prompt)}</p>
          <p className="muted">{t('dilemma.sceneHint')}</p>
          <ul className="dl-choices">
            {day.choices.map((choice, index) => {
              const issue = day.issues.find((i) => i.spot === choice.spot)!;
              return (
                <li key={index}>
                  <button
                    ref={(el) => { cards.current[choice.spot] = el; }}
                    type="button"
                    className={`dl-choice${focusSpot === choice.spot ? ' focus' : ''}`}
                    disabled={saving}
                    onClick={() => choose(index)}
                    onFocus={() => setFocusSpot(choice.spot)}
                  >
                    <span className="dl-choice-issue"><span aria-hidden="true">{issue.icon}</span> {l10n(issue.bubble)}</span>
                    <span className="dl-choice-detail">{l10n(issue.detail)}</span>
                    <strong className="dl-choice-action">{l10n(choice.action)}</strong>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {phase === 'result' && chosen && (
        <section className="dl-panel">
          <h3 ref={heading} tabIndex={-1}>{t('dilemma.whatHappened')}</h3>
          <p className={`dl-grade grade-${chosen.points}`}>{t(`dilemma.grade.${chosen.points}` as MessageKey)}</p>
          <p>{l10n(chosen.outcome)}</p>
          <p className="dl-lesson"><strong>{t('dilemma.lesson')}</strong> {l10n(chosen.lesson)}</p>
          <button type="button" className="button" onClick={next}>
            {t(lastDay ? 'dilemma.results' : 'dilemma.next')}
          </button>
        </section>
      )}

      {phase === 'summary' && (
        <Summary picks={picks} onAgain={restart} onFinish={() => onComplete({ score: scoreOf(DAYS, picks) })} saving={saving} heading={heading} fill={fill} />
      )}

      {phase !== 'summary' && (
        <p className="sr-only" role="status">
          {chosen ? `${t('dilemma.whatHappened')}: ${METER_IDS.filter((id) => chosen.effects[id]).map((id) => `${t(meterKey(id))} ${deltaLabel(chosen.effects[id] ?? 0)}`).join(', ')}` : ''}
        </p>
      )}
    </div>
  );
}

interface SummaryProps {
  picks: number[];
  saving?: boolean;
  onAgain: () => void;
  onFinish: () => void;
  heading: RefObject<HTMLHeadingElement | null>;
  fill: (key: MessageKey, values: Record<string, string | number>) => string;
}

function Summary({ picks, saving, onAgain, onFinish, heading, fill }: SummaryProps) {
  const { t, l10n } = useT();
  const { points, max } = tally(DAYS, picks);
  const result = verdict(scoreOf(DAYS, picks));
  return (
    <section className="dl-panel">
      <h3 ref={heading} tabIndex={-1}>{t('dilemma.summary')}</h3>
      <p className={`dl-verdict ${result}`}>
        <strong>{fill('dilemma.score', { points, max })}</strong> {t(`dilemma.verdict.${result}` as MessageKey)}
      </p>
      <ol className="dl-review">
        {DAYS.map((day, i) => {
          const mine = day.choices[picks[i]];
          const best = day.choices[bestChoice(day)];
          return (
            <li key={day.id}>
              <span className="muted">{l10n(day.when)}</span>
              <span>
                <span aria-hidden="true">{mine.points === 2 ? '✅ ' : '⚠️ '}</span>
                {t('dilemma.yourChoice')}: {l10n(mine.action)}
              </span>
              {mine !== best && <span className="dl-better">{t('dilemma.better')}: {l10n(best.action)}</span>}
            </li>
          );
        })}
      </ol>
      <h4>{t('dilemma.takeaways')}</h4>
      <ul className="dl-takeaways">
        {TAKEAWAYS.map((item, i) => <li key={i}>{l10n(item)}</li>)}
      </ul>
      <div className="dl-actions">
        <button type="button" className="button secondary" disabled={saving} onClick={onAgain}>{t('dilemma.again')}</button>
        <button type="button" className="button" disabled={saving} onClick={onFinish}>{t('dilemma.finish')}</button>
      </div>
    </section>
  );
}
