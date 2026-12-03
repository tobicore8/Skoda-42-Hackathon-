// Pure rules and scoring for the "Spot the Hazard" workplace walk mini-game (pack 'safety-walk').
import type { L10n } from '../../../../shared/types';

export type HazardId = 'exit' | 'spill' | 'ppe' | 'laptop' | 'overtime';
export type HazardZone = 'shop' | 'office';
export type Verdict = 'great' | 'good' | 'retry';

export interface HazardChoice {
  label: L10n;
  outcome: L10n;
  takeaway: L10n;
  points: 0 | 1 | 2;
}

export interface Hazard {
  id: HazardId;
  zone: HazardZone;
  /** Pin position in percent of the SVG scene box (0..100). */
  x: number;
  y: number;
  title: L10n;
  clue: L10n;
  choices: [HazardChoice, HazardChoice];
}

export type ResolvedMap = Partial<Record<HazardId, number>>;

export function spottedCount(hazards: readonly Hazard[], resolved: ResolvedMap): number {
  return hazards.filter((h) => resolved[h.id] !== undefined).length;
}

export function isComplete(hazards: readonly Hazard[], resolved: ResolvedMap): boolean {
  return hazards.length > 0 && spottedCount(hazards, resolved) === hazards.length;
}

export function bestChoiceIndex(hazard: Hazard): number {
  return hazard.choices.reduce((best, choice, i) => (choice.points > hazard.choices[best].points ? i : best), 0);
}

export function tally(hazards: readonly Hazard[], resolved: ResolvedMap): { points: number; max: number } {
  let points = 0;
  let max = 0;
  for (const h of hazards) {
    const pick = resolved[h.id];
    if (pick === undefined) continue;
    const choice = h.choices[pick];
    if (!choice) continue;
    points += choice.points;
    max += Math.max(...h.choices.map((c) => c.points));
  }
  return { points, max };
}

/** Normalized score in 0..1 across all hazards in the walk. */
export function scoreOf(hazards: readonly Hazard[], resolved: ResolvedMap): number {
  const maxTotal = hazards.reduce((sum, h) => sum + Math.max(...h.choices.map((c) => c.points)), 0);
  if (maxTotal === 0) return 0;
  const { points } = tally(hazards, resolved);
  return Math.round((points / maxTotal) * 100) / 100;
}

export function verdict(score: number): Verdict {
  if (score >= 0.8) return 'great';
  if (score >= 0.5) return 'good';
  return 'retry';
}
