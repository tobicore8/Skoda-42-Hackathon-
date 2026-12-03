// Game rules: XP, ranks, day streak, today's minutes and badges. Pure functions, no I/O.
// The server calls applyCompletion when a mission is finished. #30 calls awardBadges after a level test.
import type { Journey, Mission, Progress } from '../shared/types';
import { recordCompletion, type CompletionResult } from './progress';
import { isShown } from './unlock';

/** Scenario score at or above this counts as "survived" (the boat stayed afloat). */
export const SURVIVED_SCORE = 0.5;
/** Days are counted in Prague time, so a late-evening session still counts for that day. */
export const TIME_ZONE = 'Europe/Prague';
/** Total XP needed to reach rank 1, 2, 3, ... */
export const RANK_THRESHOLDS = [0, 50, 120, 220, 350, 500, 700, 950, 1250, 1600];

export const BADGES = ['first-mission', 'first-level', 'all-types', 'streak-3', 'scenario-survived', 'real-meeting'] as const;
export type BadgeId = (typeof BADGES)[number];

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
/** Calendar day in Prague as YYYY-MM-DD. */
export const dayKey = (date: Date) => dayFormat.format(date);

function previousDay(key: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function lastActiveDay(progress: Progress): string | null {
  const times = Object.values(progress.completed).map((c) => c.at).sort();
  return times.length ? dayKey(new Date(times[times.length - 1])) : null;
}

/** Rank for a total XP, with the numbers for an XP bar. xpForNext is null at the top rank. */
export function rankFor(xp: number): { rank: number; xpInRank: number; xpForNext: number | null } {
  const index = RANK_THRESHOLDS.findLastIndex((min) => xp >= min);
  const next = RANK_THRESHOLDS[index + 1];
  return { rank: index + 1, xpInRank: xp - RANK_THRESHOLDS[index], xpForNext: next === undefined ? null : next - RANK_THRESHOLDS[index] };
}

/** Minutes learned today. progress.todayMinutes is only valid on the day of the last completion. */
export function todayMinutesAt(progress: Progress, now = new Date()): number {
  return lastActiveDay(progress) === dayKey(now) ? progress.todayMinutes : 0;
}

const earned = (mission: Mission, score: number | undefined) => Math.round(mission.xp * (score ?? 1));

/**
 * Applies a finished mission: stores the result, adds XP, updates streak and today's minutes, awards badges.
 * XP is scaled by score. Repeating a mission only adds the gain of a better score, so XP cannot be farmed.
 */
export function applyCompletion(progress: Progress, journey: Journey, mission: Mission, result: CompletionResult, now = new Date()): Progress {
  const previous = progress.completed[mission.id];
  const bestScore = result.score === undefined || previous?.score === undefined
    ? result.score
    : Math.max(previous.score, result.score);
  // A failed level test clears completions, so bestXp keeps what was already paid (#124).
  const paid = Math.max(progress.bestXp?.[mission.id] ?? 0, previous ? earned(mission, previous.score) : 0);
  const xpGain = Math.max(0, earned(mission, bestScore) - paid);

  const today = dayKey(now);
  const last = lastActiveDay(progress);
  const minutes = result.seconds / 60;
  const sameDay = last === today;
  const streakDays = sameDay ? Math.max(progress.streakDays, 1) : last === previousDay(today) ? progress.streakDays + 1 : 1;
  const todayMinutes = Math.round(((sameDay ? progress.todayMinutes : 0) + minutes) * 10) / 10;

  const recorded = recordCompletion(progress, mission.id, { ...result, score: bestScore }, now);
  const bestXp = { ...progress.bestXp, [mission.id]: paid + xpGain };
  return awardBadges({ ...recorded, xp: progress.xp + xpGain, bestXp, streakDays, todayMinutes }, journey);
}

/** Adds every badge whose rule is now met. Badges are never taken away. */
export function awardBadges(progress: Progress, journey: Journey): Progress {
  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const done = Object.entries(progress.completed).flatMap(([id, c]) => (byId.has(id) ? [{ mission: byId.get(id)!, completion: c }] : []));
  const doneTypes = new Set(done.map((d) => d.mission.type));
  const journeyTypes = new Set(journey.missions.filter(isShown).map((m) => m.type));

  const rules: Record<BadgeId, boolean> = {
    'first-mission': done.length > 0,
    'first-level': Object.values(progress.levelResults).some((r) => r.passed),
    'all-types': journeyTypes.size > 0 && [...journeyTypes].every((t) => doneTypes.has(t)),
    'streak-3': progress.streakDays >= 3,
    'scenario-survived': done.some((d) => d.mission.type === 'scenario' && (d.completion.score ?? 1) >= SURVIVED_SCORE),
    'real-meeting': done.some((d) => d.mission.type === 'meeting'),
  };
  const won = BADGES.filter((id) => rules[id] && !progress.badges.includes(id));
  return won.length ? { ...progress, badges: [...progress.badges, ...won] } : progress;
}
