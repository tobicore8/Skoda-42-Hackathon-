import type { Mission } from '../../../../shared/types';

type GameConfig = Extract<Mission, { type: 'minigame' }>['config'];
type Placements = (number | undefined)[];

// One destination per item. A sort position holds one item; a match target can hold several.
export function placeItem(placements: Placements, item: number, destination: number, variant: GameConfig['variant']): Placements {
  return placements.map((current, index) => {
    if (index === item) return destination;
    if (variant === 'sort' && current === destination) return undefined;
    return current;
  });
}

export function isCorrect(config: GameConfig, item: number, destination: number | undefined): boolean {
  if (destination === undefined) return false;
  if (config.variant === 'sort') return item === destination;
  const target = config.targets?.[destination];
  return target !== undefined && config.items[item].target === target.id;
}

export function gameResult(config: GameConfig, placements: Placements) {
  if (config.items.length < 2) return { correct: 0, score: 0, filled: false, passed: false };
  const correct = config.items.filter((_, item) => isCorrect(config, item, placements[item])).length;
  const score = correct / config.items.length;
  const filled = config.items.every((_, item) => placements[item] !== undefined);
  return { correct, score, filled, passed: filled && score >= config.passScore };
}

export function shuffledItemIndexes(length: number): number[] {
  const indexes = Array.from({ length }, (_, index) => index);
  for (let index = length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [indexes[index], indexes[swap]] = [indexes[swap], indexes[index]];
  }
  if (length > 1 && indexes.every((item, index) => item === index)) {
    [indexes[0], indexes[1]] = [indexes[1], indexes[0]];
  }
  return indexes;
}
