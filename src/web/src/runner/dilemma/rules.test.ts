import { describe, expect, it } from 'vitest';
import { DAYS, TAKEAWAYS } from './content';
import { applyEffects, bestChoice, deltaLabel, METER_IDS, scoreOf, START_METERS, tally, verdict } from './rules';

describe('applyEffects', () => {
  it('adds the effects and keeps meters between 0 and 100', () => {
    expect(applyEffects({ team: 95, customer: 5, delivery: 50 }, { team: 10, customer: -15 }))
      .toEqual({ team: 100, customer: 0, delivery: 50 });
  });

  it('does not change the input', () => {
    const start = { ...START_METERS };
    applyEffects(start, { team: 10 });
    expect(start).toEqual(START_METERS);
  });
});

describe('scoring', () => {
  const best = DAYS.map(bestChoice);

  it('gives full score for the best choice every day', () => {
    expect(scoreOf(DAYS, best)).toBe(1);
    expect(verdict(1)).toBe('great');
  });

  it('counts points for the days played so far', () => {
    const weakest = DAYS[1].choices.findIndex((c) => c.points === 0);
    expect(tally(DAYS, [best[0], weakest])).toEqual({ points: 2, max: 4 });
    expect(scoreOf(DAYS, [])).toBe(0);
  });

  it('maps scores to verdicts', () => {
    expect(verdict(0.8)).toBe('great');
    expect(verdict(0.5)).toBe('good');
    expect(verdict(0.49)).toBe('retry');
  });
});

describe('deltaLabel', () => {
  it('shows a sign and hides zero', () => {
    expect(deltaLabel(10)).toBe('+10');
    expect(deltaLabel(-5)).toBe('−5');
    expect(deltaLabel(0)).toBe('');
  });
});

describe('content', () => {
  const filled = (v: { en: string; cs: string }) => v.en.trim() !== '' && v.cs.trim() !== '';

  it.each(DAYS.map((d) => [d.id, d] as const))('%s has three issues, three choices and one best choice', (_, day) => {
    const spots = day.issues.map((i) => i.spot);
    expect(new Set(spots).size).toBe(3);
    expect(day.choices).toHaveLength(3);
    expect(new Set(day.choices.map((c) => c.spot))).toEqual(new Set(spots));
    expect(day.choices.filter((c) => c.points === 2)).toHaveLength(1);
    for (const c of day.choices) {
      expect(Object.keys(c.effects).every((k) => (METER_IDS as string[]).includes(k))).toBe(true);
      expect([c.action, c.outcome, c.lesson].every(filled)).toBe(true);
    }
    expect([day.when, day.prompt, ...day.issues.flatMap((i) => [i.bubble, i.detail])].every(filled)).toBe(true);
  });

  it('does not always put the best choice in the same place', () => {
    expect(new Set(DAYS.map(bestChoice)).size).toBeGreaterThan(1);
    expect(TAKEAWAYS.every(filled)).toBe(true);
  });
});
