import { describe, expect, it } from 'vitest';
import sample from '../../../../../config/journeys/sample.json';
import { JourneySchema } from '../../../../shared/schemas';
import { gameResult, placeItem, shuffledItemIndexes } from './rules';

const games = JourneySchema.parse(sample).missions.filter((mission) => mission.type === 'minigame');
const match = games.find((game) => game.config.variant === 'match')!.config;
const sort = games.find((game) => game.config.variant === 'sort')!.config;

describe('mini-game rules', () => {
  it('lets several items share a match target and allows an item to move', () => {
    const sameTarget = placeItem([0, undefined, 2, 3], 1, 0, 'match');
    expect(sameTarget).toEqual([0, 0, 2, 3]);
    expect(placeItem(sameTarget, 1, 1, 'match')).toEqual([0, 1, 2, 3]);
  });

  it('moves a sort item and returns a displaced item to the pool', () => {
    expect(placeItem([0, 1, undefined, undefined], 1, 0, 'sort'))
      .toEqual([undefined, 0, undefined, undefined]);
  });

  it('requires all items to be placed, then awards the fraction that is correct', () => {
    expect(gameResult(match, [0, 1, 2, undefined])).toEqual({ correct: 3, score: 0.75, filled: false, passed: false });
    expect(gameResult(match, [0, 1, 2, 0])).toEqual({ correct: 3, score: 0.75, filled: true, passed: true });
    expect(gameResult(match, [0, 1, 1, 0])).toEqual({ correct: 2, score: 0.5, filled: true, passed: false });
  });

  it('scores sort items by their configured order and starts with shuffled cards', () => {
    expect(gameResult(sort, [1, 0, 2, 3]).passed).toBe(false);
    expect(gameResult(sort, [0, 1, 2, 3]).score).toBe(1);
    const order = shuffledItemIndexes(4);
    expect(order).not.toEqual([0, 1, 2, 3]);
    expect(order.toSorted()).toEqual([0, 1, 2, 3]);
  });

  it('handles incomplete admin drafts without invalid indexes or a passing score', () => {
    for (const length of [0, 1]) {
      const config = { ...sort, items: sort.items.slice(0, length), passScore: 0 };
      expect(shuffledItemIndexes(length)).toEqual(length === 0 ? [] : [0]);
      expect(gameResult(config, [0])).toEqual({ correct: 0, score: 0, filled: false, passed: false });
    }
  });
});
