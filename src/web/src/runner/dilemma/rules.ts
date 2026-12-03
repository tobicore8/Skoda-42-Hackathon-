// Game rules for "The Leadership Dilemma". Pure functions, no React, so they can be unit tested.
import type { L10n } from '../../../../shared/types';

export type MeterId = 'team' | 'customer' | 'delivery';
export type Meters = Record<MeterId, number>;
export const METER_IDS: MeterId[] = ['team', 'customer', 'delivery'];

/** Where an issue appears in the office scene. */
export type Spot = 'desk' | 'phone' | 'office';

export interface Issue {
  spot: Spot;
  icon: string;
  bubble: L10n;   // two or three words in the speech bubble
  detail: L10n;   // one sentence that explains the situation
}

export interface Choice {
  spot: Spot;                      // the issue this action deals with first
  action: L10n;
  effects: Partial<Meters>;
  points: 0 | 1 | 2;               // 2 = strongest first step
  outcome: L10n;                   // what happened, including to the issues that waited
  lesson: L10n;
}

export interface Day {
  id: string;
  when: L10n;
  prompt: L10n;
  issues: Issue[];
  choices: Choice[];
}

export const START_METERS: Meters = { team: 60, customer: 60, delivery: 60 };
export const BEST_POINTS = 2;

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** New meter values after a choice, kept between 0 and 100. */
export function applyEffects(meters: Meters, effects: Partial<Meters>): Meters {
  const next = { ...meters };
  for (const id of METER_IDS) next[id] = clamp(meters[id] + (effects[id] ?? 0));
  return next;
}

/** Points earned so far and the maximum for the days played. */
export function tally(days: Day[], picks: number[]): { points: number; max: number } {
  const points = picks.reduce((sum, pick, i) => sum + (days[i]?.choices[pick]?.points ?? 0), 0);
  return { points, max: picks.length * BEST_POINTS };
}

/** Score 0..1 for the runner. An empty game scores 0. */
export function scoreOf(days: Day[], picks: number[]): number {
  const { points, max } = tally(days, picks);
  return max === 0 ? 0 : points / max;
}

export type Verdict = 'great' | 'good' | 'retry';
export function verdict(score: number): Verdict {
  if (score >= 0.8) return 'great';
  if (score >= 0.5) return 'good';
  return 'retry';
}

export const bestChoice = (day: Day): number => day.choices.findIndex((c) => c.points === BEST_POINTS);

/** Signed label for a meter change, e.g. "+10" or "−5". Zero gives an empty string. */
export const deltaLabel = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '');
