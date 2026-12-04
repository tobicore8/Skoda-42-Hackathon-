// Management dashboard: aggregates per unit, no names and no user ids.
// Privacy design: a unit with fewer than K leaders is never shown on its own. Small units are merged into one
// "other units" group, and when that group is still smaller than K it is dropped from every number, so a total
// can not be used to work out a small unit.
import type { AppEvent, Journey, Mission, Progress, Topic } from '../shared/types';
import { isJourneyProgress } from './activity';
import type { StoredUser } from './storage';

export const K_ANONYMITY = 5;
export const OTHER_UNITS = 'other';
const DAY = 86_400_000;

export interface Kpis {
  leaders: number;
  /** Share of leaders who passed every level. */
  completionRate: number;
  /** Median days from a leader's first event to passing level 1, among those who passed it. */
  medianDaysLevel1: number | null;
  /** Share of leaders who made progress in the journey in the last 7 days (same rule as HR's stuck list). */
  activeShare7d: number;
  /** Share of leaders who completed a meeting mission with this person, null when the journey has none. */
  meetingCompletion: { hrbp: number | null; mentor: number | null };
  /** Passed level tests of all attempts. */
  levelTestPassRate: number | null;
  /** Share of thumbs that are thumbs up. */
  positiveRatingShare: number | null;
}

export interface Management {
  journeyId: string;
  k: number;
  generatedAt: string;
  overall: Kpis | null;
  /** unit is a name, or 'other' for the merged small units. */
  units: { unit: string; kpis: Kpis }[];
  privacy: { hiddenLeaders: number; mergedUnits: number; hidden: boolean };
  topicGaps: { topic: Topic; averageScore: number; answers: number }[];
  trend: { weekStart: string; activeShare: number; completions: number }[];
}

const share = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100) / 100);
const median = (values: number[]): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

interface Group { leaders: StoredUser[]; progress: Map<string, Progress>; events: AppEvent[] }

function kpis(journey: Journey, group: Group, now: number): Kpis {
  const n = group.leaders.length;
  const levelIds = journey.levels.map((l) => l.id);
  const byUser = new Map<string, AppEvent[]>();
  for (const e of group.events) byUser.set(e.userId, [...(byUser.get(e.userId) ?? []), e]);

  const finished = group.leaders.filter((u) => {
    const p = group.progress.get(u.id);
    return p !== undefined && levelIds.every((id) => p.levelResults[id]?.passed);
  }).length;

  const firstLevel = levelIds[0];
  const days = group.leaders.flatMap((u) => {
    const events = byUser.get(u.id) ?? [];
    const passed = events.find((e) => e.type === 'level_passed' && e.levelId === firstLevel);
    if (!passed) return [];
    const start = Math.min(...events.map((e) => Date.parse(e.at)));
    return [Math.max(0, Math.round((Date.parse(passed.at) - start) / DAY))];
  });

  // Same rule as the HR dashboard's 'stuck' list (#139): progress in this journey, not a login.
  const isProgress = isJourneyProgress(journey);
  const active = group.leaders.filter((u) => (byUser.get(u.id) ?? []).some((e) => isProgress(e) && now - Date.parse(e.at) <= 7 * DAY)).length;

  const meeting = (role: 'hrbp' | 'mentor') => {
    const ids = journey.missions.filter((m: Mission) => m.type === 'meeting' && m.config.withRole === role).map((m) => m.id);
    if (!ids.length) return null;
    return share(group.leaders.filter((u) => ids.some((id) => id in (group.progress.get(u.id)?.completed ?? {}))).length, n);
  };

  const passedTests = group.events.filter((e) => e.type === 'level_passed').length;
  const failedTests = group.events.filter((e) => e.type === 'level_failed').length;
  const ratings = group.events.filter((e) => e.type === 'rating'
    && (e.payload?.journeyId === undefined || e.payload.journeyId === journey.id)).map((e) => e.payload?.rating);
  const up = ratings.filter((r) => r === 1).length;

  return {
    leaders: n,
    completionRate: share(finished, n),
    medianDaysLevel1: median(days),
    activeShare7d: share(active, n),
    meetingCompletion: { hrbp: meeting('hrbp'), mentor: meeting('mentor') },
    levelTestPassRate: passedTests + failedTests ? share(passedTests, passedTests + failedTests) : null,
    positiveRatingShare: ratings.length ? share(up, ratings.length) : null,
  };
}

export function buildManagement(
  journey: Journey, users: StoredUser[], progress: Progress[], events: AppEvent[], now = Date.now(),
): Management {
  const leaders = users.filter((u) => u.role === 'leader' && u.unit && !u.canUnlockAll);
  const progressByUser = new Map(progress.filter((p) => p.journeyId === journey.id).map((p) => [p.userId, p]));

  // Units with at least K leaders stand alone; the rest are merged.
  const byUnit = new Map<string, StoredUser[]>();
  for (const u of leaders) byUnit.set(u.unit!, [...(byUnit.get(u.unit!) ?? []), u]);
  const standalone = [...byUnit.entries()].filter(([, list]) => list.length >= K_ANONYMITY).sort(([a], [b]) => a.localeCompare(b));
  const small = [...byUnit.entries()].filter(([, list]) => list.length < K_ANONYMITY);
  const merged = small.flatMap(([, list]) => list);
  const groups: { unit: string; leaders: StoredUser[] }[] = standalone.map(([unit, list]) => ({ unit, leaders: list }));
  const mergedShown = merged.length >= K_ANONYMITY;
  if (mergedShown) groups.push({ unit: OTHER_UNITS, leaders: merged });

  const shownLeaders = groups.flatMap((g) => g.leaders);
  const shownIds = new Set(shownLeaders.map((u) => u.id));
  const groupOf = (list: StoredUser[]): Group => {
    const ids = new Set(list.map((u) => u.id));
    return { leaders: list, progress: progressByUser, events: events.filter((e) => ids.has(e.userId)) };
  };

  // Quiz scores per topic over everyone who is shown. A topic needs at least K answers to appear.
  const quizTopic = new Map(journey.missions.filter((m) => m.type === 'quiz').map((m) => [m.id, m.topic]));
  const scores = new Map<Topic, number[]>();
  for (const u of shownLeaders) {
    for (const [id, c] of Object.entries(progressByUser.get(u.id)?.completed ?? {})) {
      const topic = quizTopic.get(id);
      if (topic && c.score !== undefined) scores.set(topic, [...(scores.get(topic) ?? []), c.score]);
    }
  }
  const topicGaps = [...scores.entries()]
    .filter(([, list]) => list.length >= K_ANONYMITY)
    .map(([topic, list]) => ({ topic, averageScore: share(list.reduce((a, b) => a + b, 0), list.length), answers: list.length }))
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, 3);

  // Last 8 weeks, oldest first, only for the shown leaders together.
  const isProgress = isJourneyProgress(journey);
  const shownEvents = events.filter((e) => shownIds.has(e.userId) && isProgress(e));
  const trend = Array.from({ length: 8 }, (_, i) => {
    const end = now - (7 - i) * 7 * DAY;
    const start = end - 7 * DAY;
    const inWeek = shownEvents.filter((e) => Date.parse(e.at) > start && Date.parse(e.at) <= end);
    return {
      weekStart: new Date(start).toISOString().slice(0, 10),
      activeShare: share(new Set(inWeek.map((e) => e.userId)).size, shownLeaders.length),
      completions: inWeek.filter((e) => e.type === 'mission_completed').length,
    };
  });

  return {
    journeyId: journey.id,
    k: K_ANONYMITY,
    generatedAt: new Date(now).toISOString(),
    overall: shownLeaders.length ? kpis(journey, groupOf(shownLeaders), now) : null,
    units: groups.map((g) => ({ unit: g.unit, kpis: kpis(journey, groupOf(g.leaders), now) })),
    privacy: { hiddenLeaders: mergedShown ? 0 : merged.length, mergedUnits: small.length, hidden: !mergedShown && merged.length > 0 },
    topicGaps,
    trend,
  };
}
