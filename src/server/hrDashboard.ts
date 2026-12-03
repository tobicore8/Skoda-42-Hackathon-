// HR dashboard (#35): pure aggregation over users, progress and the event log. No free text leaves here.
import { matchesAudience } from '../engine/audience';
import { emptyProgress, isShown } from '../engine/unlock';
import type { AppEvent, Journey, L10n, Progress, User } from '../shared/types';

export const STUCK_DAYS = 7;
const TOP = 5;

/** profile: set by HR on the user record; when missing, the one stored with the progress counts (synthetic cohort). */
export type HrUser = User & { profile?: Progress['profile'] };

export interface HrInput {
  journey: Journey; users: HrUser[]; progress: Progress[]; events: AppEvent[]; now: Date; unit?: string;
}

const placedMissions = (journey: Journey) => {
  const placed = new Set(journey.levels.flatMap((l) => [...l.missionIds, ...l.finalTest.missionIds]));
  return journey.missions.filter((m) => placed.has(m.id) && isShown(m));
};

export function hrOverview({ journey, users, progress, events, now, unit }: HrInput) {
  const allLeaders = users.filter((u) => u.role === 'leader');
  const leaders = allLeaders.filter((u) => !unit || u.unit === unit);
  const ids = new Set(leaders.map((u) => u.id));
  const ownEvents = events.filter((e) => ids.has(e.userId));
  const missions = placedMissions(journey);
  const progressOf = new Map(progress.filter((p) => p.journeyId === journey.id).map((p) => [p.userId, p]));
  // Each leader only counts the missions their profile shows (#122), the same rule as the leader's path.
  const missionsOf = (u: HrUser) => {
    const profile = u.profile ?? (progressOf.get(u.id) ?? emptyProgress(u.id, journey.id)).profile;
    return missions.filter((m) => matchesAudience(m.audience, profile));
  };
  const lastActive = new Map<string, string>();
  // "Stuck" means no progress in this journey: only the leader's mission and level events count.
  // Logins, other journeys and HR reminders do not end the stuck state.
  const journeyMission = new Set(journey.missions.map((m) => m.id));
  const journeyLevel = new Set(journey.levels.map((l) => l.id));
  const isProgress = (e: AppEvent) => e.type !== 'reminder_sent'
    && ((e.missionId !== undefined && journeyMission.has(e.missionId)) || (e.levelId !== undefined && journeyLevel.has(e.levelId)));
  for (const e of ownEvents) if (isProgress(e) && e.at > (lastActive.get(e.userId) ?? '')) lastActive.set(e.userId, e.at);
  const stuckBefore = new Date(now.getTime() - STUCK_DAYS * 86400000).toISOString();

  const rows = leaders.map((u) => {
    const p = progressOf.get(u.id) ?? emptyProgress(u.id, journey.id);
    const results = Object.values(p.levelResults);
    const finished = journey.levels.every((l) => p.levelResults[l.id]?.passed);
    const last = lastActive.get(u.id) ?? null;
    const mine = missionsOf(u);
    return {
      id: u.id, displayName: u.displayName, unit: u.unit ?? null, lastActive: last,
      completed: mine.filter((m) => m.id in p.completed).length,
      total: mine.length,
      levelsPassed: results.filter((r) => r.passed).length,
      testAttempts: results.reduce((sum, r) => sum + r.attempts, 0),
      pendingMeetings: mine.filter((m) => m.type === 'meeting' && !(m.id in p.completed)).length,
      finished,
      stuck: !finished && (last === null || last < stuckBefore),
    };
  }).sort((a, b) => Number(b.stuck) - Number(a.stuck) || (a.lastActive ?? '').localeCompare(b.lastActive ?? ''));

  const levels = journey.levels.map((l) => {
    const results = leaders.map((u) => progressOf.get(u.id)?.levelResults[l.id]).filter((r) => r !== undefined);
    const inLevel = missions.filter((m) => l.missionIds.includes(m.id) || l.finalTest.missionIds.includes(m.id));
    // Share of this level's missions done, over the missions each leader's profile shows.
    let done = 0;
    let possible = 0;
    for (const u of leaders) {
      const own = missionsOf(u).filter((m) => inLevel.includes(m));
      possible += own.length;
      done += own.filter((m) => m.id in (progressOf.get(u.id)?.completed ?? {})).length;
    }
    const missionsDone = possible ? done / possible : 0;
    return { id: l.id, title: l.title, leaders: leaders.length, missionsDone, passed: results.filter((r) => r.passed).length, failedAttempts: results.reduce((s, r) => s + r.attempts - (r.passed ? 1 : 0), 0) };
  });

  // Most asked quiz questions (#42): only mission id and question index are logged, never the leader's text.
  const asked = new Map<string, number>();
  for (const e of ownEvents) {
    if (e.type !== 'assistant_asked') continue;
    const key = `${e.payload?.missionId}#${e.payload?.questionIndex}`;
    asked.set(key, (asked.get(key) ?? 0) + 1);
  }
  const askedQuestions = [...asked].flatMap(([key, count]) => {
    const [missionId, index] = key.split('#');
    const mission = journey.missions.find((m) => m.id === missionId);
    const question = mission?.type === 'quiz' ? mission.config.questions[Number(index)]?.q : undefined;
    return question ? [{ missionId, questionIndex: Number(index), missionTitle: mission!.title, question, count }] : [];
  }).sort((a, b) => b.count - a.count).slice(0, TOP);

  const stats = missions.map((m) => {
    const of = ownEvents.filter((e) => e.missionId === m.id);
    const ratings = of.filter((e) => e.type === 'rating').map((e) => e.payload?.rating);
    const done = of.filter((e) => e.type === 'mission_completed');
    const doneBy = new Set(done.map((e) => e.userId));
    const seconds = done.map((e) => Number(e.payload?.seconds)).filter(Number.isFinite);
    return {
      id: m.id, title: m.title as L10n, type: m.type, estMinutes: m.estMinutes,
      up: ratings.filter((r) => r === 1).length,
      down: ratings.filter((r) => r === -1).length,
      // Skipped: started at least STUCK_DAYS ago and never finished, so leaders still working on it do not count.
      skipped: new Set(of.filter((e) => e.type === 'mission_started' && e.at < stuckBefore && !doneBy.has(e.userId)).map((e) => e.userId)).size,
      avgSeconds: seconds.length ? Math.round(seconds.reduce((a, b) => a + b, 0) / seconds.length) : null,
    };
  }).map((s) => ({ ...s, overPlan: s.avgSeconds === null ? null : Math.round((s.avgSeconds / (s.estMinutes * 60) - 1) * 100) / 100 }));
  const share = (s: { up: number; down: number }) => (s.up - s.down) / (s.up + s.down);
  const content = {
    lowestRated: stats.filter((s) => s.down > 0).sort((a, b) => share(a) - share(b) || b.down - a.down).slice(0, TOP),
    mostSkipped: stats.filter((s) => s.skipped > 0).sort((a, b) => b.skipped - a.skipped).slice(0, TOP),
    // Relative to the planned time, so a long meeting does not always top the list. Within 10 % of plan is no finding.
    slowest: stats.filter((s) => s.overPlan !== null && s.overPlan > 0.1).sort((a, b) => b.overPlan! - a.overPlan!).slice(0, TOP),
  };

  const units = [...new Set(allLeaders.flatMap((u) => u.unit ?? []))].sort();
  return { journeyId: journey.id, stuckDays: STUCK_DAYS, units, leaders: rows, levels, askedQuestions, content };
}

/** One leader for HR: level results and completed missions with time and score. No notes or reflections. */
export function leaderDetail(journey: Journey, user: User, progress: Progress | null, profile?: Progress['profile']) {
  const p = progress ?? emptyProgress(user.id, journey.id);
  return {
    id: user.id, displayName: user.displayName, unit: user.unit ?? null,
    /** Set by HR; without one the leader sees the default path (first-time, office). */
    profile: profile ?? p.profile,
    levels: journey.levels.map((l) => ({ id: l.id, title: l.title, ...(p.levelResults[l.id] ?? { score: null, passed: false, attempts: 0 }) })),
    completed: journey.missions.filter((m) => m.id in p.completed).map((m) => {
      const { at, seconds, score } = p.completed[m.id];
      return { id: m.id, title: m.title, at, seconds, ...(score === undefined ? {} : { score }) };
    }),
  };
}
