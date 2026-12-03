// "Spot the Hazard" interactive workplace walk (scenario pack 'safety-walk').
// Leaders inspect a combined shop-floor and office scene, tap 5 hidden safety & compliance issues,
// decide how to intervene, and see the workplace update in real time.
import { useEffect, useRef, useState } from 'react';
import { useT, type MessageKey } from '../../i18n';
import type { RendererProps } from '../pick';
import { HAZARDS, TAKEAWAYS } from './content';
import { FloorScene } from './FloorScene';
import {
  bestChoiceIndex, isComplete, scoreOf, spottedCount, tally, verdict,
  type Hazard, type HazardId, type ResolvedMap,
} from './rules';
import './hazard.css';

type Phase = 'intro' | 'walk' | 'summary';

export function SpotTheHazard({ onComplete, saving }: RendererProps<'scenario'>) {
  const { t, l10n } = useT();
  const [phase, setPhase] = useState<Phase>('intro');
  const [resolved, setResolved] = useState<ResolvedMap>({});
  const [activeId, setActiveId] = useState<HazardId | null>(null);
  const [justAnswered, setJustAnswered] = useState<HazardId | null>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);

  const spotted = spottedCount(HAZARDS, resolved);
  const total = HAZARDS.length;
  const done = isComplete(HAZARDS, resolved);
  const score = scoreOf(HAZARDS, resolved);
  const { points, max } = tally(HAZARDS, resolved);
  const maxPossible = HAZARDS.reduce((sum, h) => sum + Math.max(...h.choices.map((c) => c.points)), 0);

  const activeHazard: Hazard | undefined = activeId ? HAZARDS.find((h) => h.id === activeId) : undefined;
  const activeChoiceIndex = activeHazard ? resolved[activeHazard.id] : undefined;
  const activeChoice = activeHazard && activeChoiceIndex !== undefined ? activeHazard.choices[activeChoiceIndex] : undefined;

  useEffect(() => {
    if (activeId || phase === 'summary') panelHeading.current?.focus();
  }, [activeId, phase, justAnswered]);

  const fill = (key: MessageKey, values: Record<string, string | number>) =>
    Object.entries(values).reduce((text, [k, v]) => text.replace(`{${k}}`, String(v)), t(key));

  function openHazard(id: HazardId) {
    if (phase === 'intro') setPhase('walk');
    setActiveId(id);
    setJustAnswered(null);
  }

  function pickChoice(hazard: Hazard, index: number) {
    if (saving || resolved[hazard.id] !== undefined) return;
    setResolved((prev) => ({ ...prev, [hazard.id]: index }));
    setJustAnswered(hazard.id);
  }

  function nextHazard() {
    if (done) {
      setActiveId(null);
      setPhase('summary');
      return;
    }
    const remaining = HAZARDS.find((h) => resolved[h.id] === undefined);
    setActiveId(remaining ? remaining.id : null);
    setJustAnswered(null);
  }

  function restart() {
    setResolved({});
    setActiveId(null);
    setJustAnswered(null);
    setPhase('walk');
  }

  const pinSymbol = (h: Hazard) => {
    const pick = resolved[h.id];
    if (pick === undefined) return '!';
    return h.choices[pick].points === 2 ? '✓' : '~';
  };

  const pinState = (h: Hazard) => {
    const pick = resolved[h.id];
    if (pick === undefined) return 'open';
    return h.choices[pick].points === 2 ? 'good' : 'warn';
  };

  return (
    <div className="hazard">
      {/* HUD: Score block + inspection progress bar (DESIGN.md 5.8 & 6) */}
      <div className="hz-hud">
        <div className="hz-score-block">
          <span className="hz-label">{t('hazard.spottedLabel')}</span>
          <strong className="hz-big">{spotted} / {total}</strong>
        </div>
        <div className="hz-progress-box">
          <div className="hz-progress-meta">
            <span>{t('hazard.progressTitle')}</span>
            <strong>{fill('hazard.points', { points, max: maxPossible })}</strong>
          </div>
          <div
            className="hz-bar"
            role="progressbar"
            aria-label={t('hazard.progressTitle')}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={spotted}
          >
            <span style={{ transform: `scaleX(${spotted / total})` }} />
          </div>
          <p className="hz-hint">{t(done ? 'hazard.allSpotted' : 'hazard.tapHint')}</p>
        </div>
      </div>

      {/* Interactive flat-vector floorplan with overlaid hotspot buttons */}
      <div className="hz-scene">
        <FloorScene resolved={resolved} active={activeId} />
        <div className="hz-zone-tags" aria-hidden="true">
          <span>{t('hazard.zone.shop')}</span>
          <span>{t('hazard.zone.office')}</span>
        </div>

        {phase !== 'intro' && HAZARDS.map((h, i) => {
          const state = pinState(h);
          const isSelected = activeId === h.id;
          const statusText = state === 'open'
            ? t('hazard.status.open')
            : state === 'good'
              ? t('hazard.status.fixed')
              : t('hazard.status.partial');
          return (
            <button
              key={h.id}
              type="button"
              className={`hz-pin ${state}${isSelected ? ' selected' : ''}`}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              aria-pressed={isSelected}
              aria-label={`${i + 1}. ${l10n(h.title)} — ${statusText}`}
              onClick={() => openHazard(h.id)}
            >
              <span aria-hidden="true">{pinSymbol(h)}</span>
            </button>
          );
        })}

        {phase === 'intro' && (
          <div className="hz-overlay">
            <div className="hz-intro">
              <p className="hz-label-dark">{t('hazard.briefLabel')}</p>
              <p>{t('hazard.intro')}</p>
              <button type="button" className="button" onClick={() => setPhase('walk')}>
                {t('hazard.start')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Accessible quick-jump checklist for keyboard and narrow mobile screens */}
      {phase === 'walk' && (
        <ul className="hz-chips" aria-label={t('hazard.listLabel')}>
          {HAZARDS.map((h, i) => {
            const state = pinState(h);
            const selected = activeId === h.id;
            return (
              <li key={h.id}>
                <button
                  type="button"
                  className={`hz-chip ${state}${selected ? ' selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => openHazard(h.id)}
                >
                  <span className="hz-chip-mark" aria-hidden="true">{state === 'open' ? i + 1 : pinSymbol(h)}</span>
                  <span>{state === 'open' ? fill('hazard.spotNumber', { n: i + 1 }) : l10n(h.title)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Active hazard inspection & reaction panel */}
      {phase === 'walk' && activeHazard && (
        <section className="hz-panel" aria-live="polite">
          <div className="hz-panel-head">
            <span className="type-tag">{t(`hazard.zone.${activeHazard.zone}` as MessageKey)}</span>
            <h3 ref={panelHeading} tabIndex={-1}>{l10n(activeHazard.title)}</h3>
          </div>
          <p>{l10n(activeHazard.clue)}</p>

          {!activeChoice ? (
            <>
              <p className="hz-question">{t('hazard.howRespond')}</p>
              <div className="hz-choices">
                {activeHazard.choices.map((choice, index) => (
                  <button
                    key={index}
                    type="button"
                    className="hz-choice"
                    disabled={saving}
                    onClick={() => pickChoice(activeHazard, index)}
                  >
                    <span className="hz-choice-letter" aria-hidden="true">{index === 0 ? 'A' : 'B'}</span>
                    <span>{l10n(choice.label)}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="hz-feedback" role="status">
              <p className={`hz-grade grade-${activeChoice.points}`}>
                <span aria-hidden="true">{activeChoice.points === 2 ? '✓ ' : '⚠ '}</span>
                {t(`hazard.grade.${activeChoice.points}` as MessageKey)}
              </p>
              <p>{l10n(activeChoice.outcome)}</p>
              <p className="hz-takeaway">
                <strong>{t('hazard.rule')}</strong> {l10n(activeChoice.takeaway)}
              </p>
              <button type="button" className="button" onClick={nextHazard}>
                {t(done ? 'hazard.seeSummary' : 'hazard.next')}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === 'walk' && !activeHazard && (
        <section className="hz-panel">
          <p className="muted">{t(done ? 'hazard.allSpotted' : 'hazard.pickPrompt')}</p>
          {done && (
            <button type="button" className="button" onClick={() => setPhase('summary')}>
              {t('hazard.seeSummary')}
            </button>
          )}
        </section>
      )}

      {/* Final walk summary */}
      {phase === 'summary' && (
        <section className="hz-panel">
          <h3 ref={panelHeading} tabIndex={-1}>{t('hazard.summaryTitle')}</h3>
          <p className={`hz-verdict ${verdict(score)}`}>
            <strong>{fill('hazard.summaryScore', { points, max })}</strong>{' '}
            {t(`hazard.verdict.${verdict(score)}` as MessageKey)}
          </p>
          <ol className="hz-review">
            {HAZARDS.map((h) => {
              const pick = resolved[h.id] ?? 0;
              const mine = h.choices[pick];
              const best = h.choices[bestChoiceIndex(h)];
              return (
                <li key={h.id}>
                  <strong>{l10n(h.title)}</strong>
                  <span>
                    <span aria-hidden="true">{mine.points === 2 ? '✓ ' : '⚠ '}</span>
                    {l10n(mine.label)}
                  </span>
                  {mine !== best && (
                    <span className="hz-better">{t('hazard.better')}: {l10n(best.label)}</span>
                  )}
                </li>
              );
            })}
          </ol>
          <h4>{t('hazard.takeaways')}</h4>
          <ul className="hz-takeaways">
            {TAKEAWAYS.map((item, i) => <li key={i}>{l10n(item)}</li>)}
          </ul>
          <div className="hz-actions">
            <button type="button" className="button secondary" disabled={saving} onClick={restart}>
              {t('hazard.again')}
            </button>
            <button type="button" className="button" disabled={saving} onClick={() => onComplete({ score })}>
              {t('hazard.finish')}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
