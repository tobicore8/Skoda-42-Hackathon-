import { useState, type DragEvent } from 'react';
import { useT } from '../../i18n';
import type { RendererProps } from '../pick';
import { gameResult, isCorrect, placeItem, shuffledItemIndexes } from './rules';
import './minigame.css';

const dragType = 'application/x-journey-minigame-item';

export function Minigame({ mission, onComplete, saving }: RendererProps<'minigame'>) {
  const { t, l10n, locale } = useT();
  const config = mission.config;
  const { items, variant } = config;
  const [order] = useState(() => shuffledItemIndexes(items.length));
  const [placements, setPlacements] = useState<(number | undefined)[]>(() => items.map(() => undefined));
  const [selected, setSelected] = useState<number>();
  const [lastPlacement, setLastPlacement] = useState<number>();
  const destinations = variant === 'sort'
    ? items.map((_, index) => t('minigame.position').replace('{number}', String(index + 1)))
    : (config.targets ?? []).map((target) => l10n(target.label));
  const { correct, score, filled, passed } = gameResult(config, placements);
  const required = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(config.passScore);

  function place(item: number, destination: number) {
    if (saving) return;
    setPlacements((current) => placeItem(current, item, destination, variant));
    setSelected(undefined);
    setLastPlacement(item);
  }

  function drop(event: DragEvent<HTMLLIElement>, destination: number) {
    if (!event.dataTransfer.types.includes(dragType)) return;
    event.preventDefault();
    const item = Number.parseInt(event.dataTransfer.getData(dragType), 10);
    if (Number.isInteger(item) && item >= 0 && item < items.length) place(item, destination);
  }

  const feedback = lastPlacement === undefined
    ? ''
    : t(isCorrect(config, lastPlacement, placements[lastPlacement]) ? 'minigame.correct' : 'minigame.incorrect');

  if (items.length < 2) return <p className="notice">{t('minigame.incomplete')}</p>;

  return (
    <div className="minigame">
      <p>{l10n(config.prompt)}</p>
      <p className="muted">{t('minigame.controls')}</p>
      <div className="minigame-board">
        <section className="minigame-column">
          <h3 className="minigame-step">{t('minigame.cards')}</h3>
          <ul className="minigame-list" aria-label={t('minigame.cards')}>
            {order.map((item) => {
              const destination = placements[item];
              const state = selected === item ? ' selected' : destination !== undefined ? ' placed' : '';
              return (
                <li key={item}>
                  <button
                    type="button"
                    className={`minigame-card${state}`}
                    aria-pressed={selected === item}
                    draggable={!saving}
                    disabled={saving}
                    onClick={() => setSelected(selected === item ? undefined : item)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(dragType, String(item));
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                  >
                    <span className="minigame-card-text">{l10n(items[item].label)}</span>
                    {destination !== undefined && (
                      <span className="minigame-placement"><span aria-hidden="true">→ </span>{destinations[destination]}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="minigame-column">
          <h3 className="minigame-step">{t('minigame.destinations')}</h3>
          <ul className="minigame-list" aria-label={t('minigame.destinations')}>
            {destinations.map((label, destination) => (
              <li
                key={destination}
                onDragOver={(event) => {
                  if (!saving && event.dataTransfer.types.includes(dragType)) event.preventDefault();
                }}
                onDrop={(event) => drop(event, destination)}
              >
                <button
                  type="button"
                  className={`minigame-destination${selected !== undefined ? ' ready' : ''}`}
                  disabled={saving}
                  aria-disabled={selected === undefined || saving}
                  onClick={() => {
                    if (selected !== undefined) place(selected, destination);
                  }}
                >
                  <span className="minigame-destination-label">
                    {label}
                    {selected !== undefined && <span className="minigame-hint">{t('minigame.placeHere')}</span>}
                  </span>
                  {order.filter((item) => placements[item] === destination).map((item) => {
                    const right = isCorrect(config, item, destination);
                    return (
                      <span key={item} className={`minigame-chip ${right ? 'right' : 'wrong'}`}>
                        <span aria-hidden="true">{right ? '✓' : '✗'} </span>
                        {l10n(items[item].label)}
                        <span className="sr-only"> · {t(right ? 'minigame.correct' : 'minigame.incorrect')}</span>
                      </span>
                    );
                  })}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p role="status" className="minigame-status">
        {feedback && `${feedback}. `}
        {t('minigame.score').replace('{correct}', String(correct)).replace('{total}', String(items.length))}
        {' '}{t('minigame.required').replace('{percent}', required)}
        {filled && !passed && ` ${t('minigame.retry')}`}
      </p>
      <button type="button" className="button" disabled={!passed || saving} onClick={() => onComplete({ score })}>
        {t('minigame.finish')}
      </button>
    </div>
  );
}
