// Plays one part of a Boot & Wasser chapter. No router, no global state: the caller passes the part and gets the result.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Boat } from './Boat';
import { advance, availableOptions, choose, resolveOption, startChapter } from './engine';
import type { Locale } from './i18n';
import { missionChapter, scoreFor } from './pack';
import { REFERENCES } from './scenarios';
import { strings, type Strings } from './strings';
import { METRIC_KEYS, type Arrival, type Chapter, type Effects, type GameState, type Metrics } from './types';
import './scenario.css';

export interface ScenarioResult { score: number; survived: boolean; metrics: Metrics }

interface Props {
  pack: string;
  role: string;
  chapter: string;
  locale: Locale;
  onFinish: (result: ScenarioResult) => void;
  disabled?: boolean;
}

type Phase = { kind: 'decide'; arrivals: Arrival[] } | { kind: 'result' } | { kind: 'end' };


export function ScenarioPlayer({ pack, role, chapter: chapterId, locale, onFinish, disabled }: Props) {
  const t = strings(locale);
  // Throws for an unknown pack, role or part: check with findPart() first.
  const chapter = missionChapter(role, chapterId, locale, pack);
  const [start, setStart] = useState(() => startChapter(chapter));
  const [state, setState] = useState<GameState>(start.state);
  const [phase, setPhase] = useState<Phase>({ kind: 'decide', arrivals: start.arrivals });
  const heading = useRef<HTMLHeadingElement>(null);

  // Keyboard and screen-reader focus moves to the new content on every step.
  useEffect(() => { heading.current?.focus(); }, [phase, state.index]);

  function restart() {
    const fresh = startChapter(chapter);
    setStart(fresh);
    setState(fresh.state);
    setPhase({ kind: 'decide', arrivals: fresh.arrivals });
  }

  function next() {
    if (state.capsized) return setPhase({ kind: 'end' });
    const { state: advanced, arrivals } = advance(state, chapter);
    setState(advanced);
    setPhase(advanced.finished || advanced.capsized ? { kind: 'end' } : { kind: 'decide', arrivals });
  }

  const sc = chapter.scenarios[Math.min(state.index, chapter.scenarios.length - 1)];
  const n = chapter.scenarios.length;

  return (
    <div className="bw">
      <div className="bw-side">
        <Boat metrics={state.metrics} capsized={state.capsized} t={t} />
        <Meters metrics={state.metrics} energy={state.energy} t={t} />
      </div>

      <div className="bw-main">
        {phase.kind === 'end' ? (
          <End state={state} chapter={chapter} t={t} heading={heading} disabled={disabled} onReplay={restart}
            onFinish={() => onFinish({ score: scoreFor(state), survived: !state.capsized, metrics: state.metrics })} />
        ) : (
          <>
            <p className="muted small">{t.scenarioOf(state.index + 1, n)}</p>
            <ol className="bw-track" aria-hidden="true">
              {chapter.scenarios.map((s, i) => <li key={s.id} className={i < state.index ? 'done' : i === state.index ? 'now' : ''} />)}
            </ol>

            {phase.kind === 'decide' && phase.arrivals.length > 0 && (
              <section className="bw-arrivals">
                <h3>{t.consequenceTitle}</h3>
                <ul>
                  {phase.arrivals.map((a, i) => (
                    <li key={i}>
                      <p className="muted small">{a.kind === 'delayed' ? t.consequenceDelayed(a.text) : t.consequenceEnter}</p>
                      <p><em>{a.kind === 'delayed' ? laterText(chapter, a) : a.text}</em></p>
                      <Chips effects={a.effects} t={t} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {phase.kind === 'decide' && (
              <section>
                <h2 ref={heading} tabIndex={-1}>{sc.title}</h2>
                <p><strong>{t.you}:</strong> {sc.you}</p>
                <p className="bw-situation">{sc.situation}</p>
                <p className="muted"><strong>{t.whatWouldYouDo}</strong></p>
                {state.energy === 0 && <p className="notice">{t.autopilot}</p>}
                <div className="bw-options">
                  {sc.options.map((o) => {
                    const ok = availableOptions(state, sc).some((a) => a.id === o.id);
                    const r = resolveOption(state, sc, o.id);
                    return (
                      <button key={o.id} type="button" className="bw-option" disabled={!ok}
                        onClick={() => { setState(choose(state, chapter, o.id)); setPhase({ kind: 'result' }); }}>
                        <span className="bw-option-id">{o.id}</span>
                        <span className="bw-option-text">
                          <strong>{o.label}</strong>
                          {o.description && <span className="muted small">{o.description}</span>}
                          {r.energy !== o.energy && r.notes.map((note) => <span key={note} className="small"><em>{t.earlierDecision}: {note}</em></span>)}
                          {!ok && <span className="small bw-down">{t.notAffordable}</span>}
                        </span>
                        <span className="bw-cost">{t.energyCost(r.energy)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {phase.kind === 'result' && <Result state={state} chapter={chapter} t={t} heading={heading} onNext={next} />}
          </>
        )}
        <p className="muted small">{t.setting}</p>
      </div>
    </div>
  );
}

function Result({ state, chapter, t, heading, onNext }: { state: GameState; chapter: Chapter; t: Strings; heading: RefObject<HTMLHeadingElement | null>; onNext: () => void }) {
  const sc = chapter.scenarios[state.index];
  const choice = state.history[state.index];
  const chosen = sc.options.find((o) => o.id === choice.optionId)!;
  return (
    <section className="bw-result">
      <h2 ref={heading} tabIndex={-1}>{t.yourChoice}: {chosen.id}. {chosen.label}</h2>
      {chosen.outcome && <><h3>{t.whatHappens}</h3><p>{chosen.outcome}</p></>}
      <h3>{t.immediateEffects}</h3>
      {Object.values(choice.effects).some((d) => d) ? <Chips effects={choice.effects} t={t} /> : <p>{t.noImmediate}</p>}
      {choice.notes.map((note) => <p key={note} className="small"><em>{t.earlierDecision}: {note}</em></p>)}
      {state.capsized && <p className="error" role="alert"><strong>{t.capsizedTitle}</strong> {t.capsizedText}</p>}
      <div className="notice">
        <h3>{t.research}</h3>
        <p>{sc.debrief}</p>
        <p className="muted small">{t.competency}: {sc.competency}</p>
        <details>
          <summary className="small">{t.sources}</summary>
          <ul className="small">{sc.anchors.map((a) => <li key={a}>{REFERENCES[a] ?? a}</li>)}</ul>
        </details>
      </div>
      <button type="button" className="button" onClick={onNext}>{t.continue}</button>
    </section>
  );
}

function End({ state, chapter, t, heading, disabled, onReplay, onFinish }: {
  state: GameState; chapter: Chapter; t: Strings; heading: RefObject<HTMLHeadingElement | null>;
  disabled?: boolean; onReplay: () => void; onFinish: () => void;
}) {
  return (
    <section className="bw-end">
      <h2 ref={heading} tabIndex={-1}>{state.capsized ? t.capsizedTitle : t.afloatTitle}</h2>
      <p>{state.capsized ? t.capsizedText : t.summaryNoGrade}</p>
      <h3>{t.yourPath}</h3>
      <ol>
        {state.history.map((c) => {
          const sc = chapter.scenarios.find((s) => s.id === c.scenarioId)!;
          return <li key={c.scenarioId}>{sc.title}: <strong>{c.optionId}. {sc.options.find((o) => o.id === c.optionId)?.label}</strong></li>;
        })}
      </ol>
      <div className="row">
        <button type="button" className="button" onClick={onFinish} disabled={disabled}>{t.finish}</button>
        <button type="button" className="button secondary" onClick={onReplay} disabled={disabled}>{t.replay}</button>
      </div>
    </section>
  );
}

function laterText(chapter: Chapter, a: Arrival): string | undefined {
  const src = chapter.scenarios.find((s) => s.id === a.scenarioId);
  if (a.flag) return src?.callbacks.find((c) => c.flag === a.flag)?.addDelayed?.outcome;
  return src?.options.find((o) => o.id === a.optionId)?.delayed?.outcome;
}

function Chips({ effects, t }: { effects: Effects; t: Strings }) {
  const entries = METRIC_KEYS.filter((k) => (effects[k] ?? 0) !== 0);
  if (!entries.length) return null;
  return (
    <ul className="bw-chips" aria-label={t.immediateEffects}>
      {entries.map((k) => {
        const d = effects[k]!;
        return <li key={k} className={d > 0 ? 'up' : 'down'}>{t.metricNames[k]} {d > 0 ? `+${d}` : `−${Math.abs(d)}`}</li>;
      })}
    </ul>
  );
}

function Meters({ metrics, energy, t }: { metrics: Metrics; energy: number; t: Strings }) {
  return (
    <dl className="bw-meters">
      {METRIC_KEYS.map((k) => (
        <div key={k}>
          <dt>{t.metricNames[k]}</dt>
          <dd><meter min={0} max={10} low={3} optimum={10} value={metrics[k]} aria-label={t.metricNames[k]} /> <span>{metrics[k]}/10</span></dd>
        </div>
      ))}
      <div><dt>{t.energy}</dt><dd><span>{energy}</span></dd></div>
    </dl>
  );
}
