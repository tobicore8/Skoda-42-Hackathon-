import { describe, expect, it } from 'vitest';
import { HAZARDS, TAKEAWAYS } from './content';
import { bestChoiceIndex, isComplete, scoreOf, spottedCount, tally, verdict } from './rules';

describe('Spot the Hazard rules', () => {
  it('tracks spotted count and completion', () => {
    expect(spottedCount(HAZARDS, {})).toBe(0);
    expect(isComplete(HAZARDS, {})).toBe(false);

    const partial = { exit: 0, ppe: 1 };
    expect(spottedCount(HAZARDS, partial)).toBe(2);
    expect(isComplete(HAZARDS, partial)).toBe(false);

    const all = Object.fromEntries(HAZARDS.map((h) => [h.id, bestChoiceIndex(h)]));
    expect(spottedCount(HAZARDS, all)).toBe(HAZARDS.length);
    expect(isComplete(HAZARDS, all)).toBe(true);
  });

  it('scores full points when every hazard gets the strongest response', () => {
    const allBest = Object.fromEntries(HAZARDS.map((h) => [h.id, bestChoiceIndex(h)]));
    expect(tally(HAZARDS, allBest)).toEqual({ points: 10, max: 10 });
    expect(scoreOf(HAZARDS, allBest)).toBe(1);
    expect(verdict(1)).toBe('great');
  });

  it('scores partial and weak walks accurately', () => {
    expect(scoreOf(HAZARDS, {})).toBe(0);
    const allWorst = Object.fromEntries(
      HAZARDS.map((h) => [h.id, h.choices.findIndex((c) => c.points < 2)]),
    );
    expect(scoreOf(HAZARDS, allWorst)).toBe(0.1);
    expect(verdict(0.1)).toBe('retry');
    expect(verdict(0.8)).toBe('great');
    expect(verdict(0.5)).toBe('good');
    expect(verdict(0.49)).toBe('retry');
  });
});

describe('Spot the Hazard content', () => {
  const filled = (v: { en: string; cs: string }) => v.en.trim() !== '' && v.cs.trim() !== '';

  it('has 5 unique hazards with valid coordinates, EN/CS copy and one clear best choice each', () => {
    expect(HAZARDS).toHaveLength(5);
    expect(new Set(HAZARDS.map((h) => h.id)).size).toBe(5);
    for (const h of HAZARDS) {
      expect(h.x).toBeGreaterThan(5);
      expect(h.x).toBeLessThan(95);
      expect(h.y).toBeGreaterThan(15);
      expect(h.y).toBeLessThan(90);
      expect(filled(h.title)).toBe(true);
      expect(filled(h.clue)).toBe(true);
      expect(h.choices).toHaveLength(2);
      expect(h.choices.filter((c) => c.points === 2)).toHaveLength(1);
      for (const c of h.choices) {
        expect([c.label, c.outcome, c.takeaway].every(filled)).toBe(true);
      }
    }
  });

  it('does not always place the best choice in the same slot', () => {
    expect(new Set(HAZARDS.map(bestChoiceIndex)).size).toBeGreaterThan(1);
    expect(TAKEAWAYS.every(filled)).toBe(true);
  });
});
