// Synthetic cohort for the dashboards: about 40 invented leaders in 3 units over 8 weeks.
// Pure and deterministic: the same journey always gives the same cohort (fixed random seed and fixed end date).
// Progress is produced with the real game rules, so XP, streaks and badges are consistent.
import { applyCompletion } from '../engine/rules';
import { emptyProgress, journeyState } from '../engine/unlock';
import type { AppEvent, Journey, Progress } from '../shared/types';
import type { StoredUser } from './storage';

export const COHORT_PREFIX = 'cohort-';
export const COHORT_END = '2026-12-04T12:00:00Z';
const WEEKS = 8;
const UNITS = [
  { name: 'Unit A', size: 16 },
  { name: 'Unit B', size: 14 },
  { name: 'Unit C', size: 7 },
  // Smaller than k (5): the management dashboard shows its privacy rule on real data (#139).
  { name: 'Unit D', size: 3 },
];

// Questions the material does not answer (#79), as normalized topics with how many leaders asked them.
const MISSING_TOPICS: [string, number][] = [['overtime approval', 6], ['shift handover', 4], ['company car rules', 3], ['parking pass', 2]];

const FIRST = ['Alena', 'Bohdan', 'Cyril', 'Dana', 'Emil', 'Frida', 'Gustav', 'Hana', 'Ivo', 'Jana', 'Karel', 'Lenka', 'Milan', 'Nora', 'Oto', 'Petra'];
const LAST = ['Brdlik', 'Cervenak', 'Dolezal', 'Hrabal', 'Jelinek', 'Kratochvil', 'Lukes', 'Marek', 'Novotna', 'Opletal', 'Pospisil', 'Rybar', 'Sedlak', 'Tichy', 'Urban', 'Vlcek', 'Zeman'];

/** Small seeded random number generator (mulberry32). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Cohort { users: StoredUser[]; progress: Progress[]; events: AppEvent[] }

/** `end` is the newest moment in the cohort. `make setup` passes the current hour, so the dates stay fresh. */
export function buildCohort(journey: Journey, end = new Date(COHORT_END)): Cohort {
  const random = rng(42);
  const between = (min: number, max: number) => min + random() * (max - min);
  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const levelOf = new Map(journey.levels.flatMap((l) => [...l.missionIds, ...l.finalTest.missionIds].map((id) => [id, l] as const)));
  // Some missions are disliked by design, so "lowest rated" in the HR dashboard has something to show.
  const disliked = new Set(journey.missions.filter((_, i) => i % 5 === 3).map((m) => m.id));
  // A few missions take twice as long as planned, so "longest compared to plan" has a finding.
  const slow = new Set(journey.missions.filter((_, i) => i % 7 === 4).map((m) => m.id));

  const out: Cohort = { users: [], progress: [], events: [] };
  let n = 0;
  for (const unit of UNITS) {
    for (let i = 0; i < unit.size; i++) {
      n++;
      const id = `${COHORT_PREFIX}${String(n).padStart(2, '0')}`;
      out.users.push({
        id, username: id, role: 'leader', unit: unit.name, passwordHash: 'disabled',
        displayName: `${FIRST[n % FIRST.length]} ${LAST[(n * 7) % LAST.length]}`,
      });

      let progress: Progress = {
        ...emptyProgress(id, journey.id),
        profile: { experience: random() < 0.5 ? 'first' : 'experienced', environment: random() < 0.7 ? 'office' : 'production' },
      };
      const joinedDaysAgo = Math.floor(between(3, WEEKS * 7));
      const activeChance = between(0.25, 0.75);
      const stuckAfter = random() < 0.2 ? Math.floor(between(2, joinedDaysAgo)) : Infinity; // days after joining
      const failFirstTest = random() < 0.25;
      const events: AppEvent[] = [];
      const emit = (e: AppEvent) => events.push(e);
      let lastLogin = end;

      for (let day = 0; day <= joinedDaysAgo && day <= stuckAfter; day++) {
        if (day > 0 && random() > activeChance) continue;
        let at = new Date(end.getTime() - (joinedDaysAgo - day) * 86400000);
        at = new Date(at.getTime() - 3600000 - Math.floor(between(0, 8 * 3600)) * 1000); // working hours, before the end date
        emit({ type: 'login', userId: id, at: at.toISOString() });
        lastLogin = at;

        const sessionMissions = 1 + Math.floor(random() * 3);
        for (let k = 0; k < sessionMissions; k++) {
          const nextId = journeyState(journey, progress).next;
          const mission = nextId ? byId.get(nextId) : undefined;
          if (!mission) break;
          const level = levelOf.get(mission.id)!;
          const isTest = level.finalTest.missionIds.includes(mission.id);
          const seconds = Math.round(mission.estMinutes * 60 * between(0.6, 1.5) * (slow.has(mission.id) ? 2 : 1));
          const start = new Date(at.getTime() + k * 600000);
          const done = new Date(start.getTime() + seconds * 1000);
          emit({ type: 'mission_started', userId: id, missionId: mission.id, at: start.toISOString() });

          const failing = isTest && failFirstTest && !progress.levelResults[level.id];
          const score = mission.type === 'quiz' || isTest ? (failing ? between(0.3, 0.6) : between(0.7, 1)) : undefined;
          progress = applyCompletion(progress, journey, mission, score === undefined ? { seconds } : { seconds, score }, done);
          emit({ type: 'mission_completed', userId: id, missionId: mission.id, at: done.toISOString(), payload: { seconds, ...(score === undefined ? {} : { score }) } });
          // Quiz help (#42) for the HR dashboard; derived from counters so the random sequence stays unchanged.
          if (mission.type === 'quiz' && (n + day) % 3 === 0) {
            emit({ type: 'assistant_asked', userId: id, missionId: mission.id, at: start.toISOString(),
              payload: { missionId: mission.id, questionIndex: (n + k) % mission.config.questions.length } });
          }
          if (mission.type === 'meeting') emit({ type: 'meeting_verified', userId: id, missionId: mission.id, at: done.toISOString() });
          if (random() < 0.3) {
            const down = random() < (disliked.has(mission.id) ? 0.6 : 0.1);
            emit({ type: 'rating', userId: id, missionId: mission.id, at: done.toISOString(), payload: { rating: down ? -1 : 1 } });
          }

          // Level test: scored once all of its missions are done.
          if (isTest && level.finalTest.missionIds.every((m) => m in progress.completed)) {
            const scores = level.finalTest.missionIds.map((m) => progress.completed[m].score ?? 1);
            const levelScore = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100;
            const passed = levelScore >= level.finalTest.passScore;
            const attempts = (progress.levelResults[level.id]?.attempts ?? 0) + 1;
            progress = { ...progress, levelResults: { ...progress.levelResults, [level.id]: { score: levelScore, passed, attempts } } };
            emit({ type: passed ? 'level_passed' : 'level_failed', userId: id, levelId: level.id, at: done.toISOString(), payload: { score: levelScore } });
            if (!passed) {
              // Retry: the test missions start again.
              const completed = { ...progress.completed };
              for (const m of level.finalTest.missionIds) delete completed[m];
              progress = { ...progress, completed };
            }
          }
        }
      }
      // A leader who stopped opened the next mission and never finished it ("most often left unfinished").
      const openId = stuckAfter < Infinity ? journeyState(journey, progress).next : null;
      if (openId) emit({ type: 'mission_started', userId: id, missionId: openId, at: new Date(lastLogin.getTime() + 40 * 60000).toISOString() });
      out.progress.push(progress);
      out.events.push(...events);
    }
  }
  // Fixed, no random numbers used, so the rest of the cohort stays the same. One day apart, at 10:00 UTC.
  let k = 0;
  for (const [topic, askers] of MISSING_TOPICS) {
    for (let i = 0; i < askers; i++, k++) {
      const at = new Date(end.getTime() - (k + 1) * 86400000 - 2 * 3600000).toISOString();
      out.events.push({ type: 'assistant_no_answer', userId: out.users[(k * 7) % out.users.length].id, at, payload: { topic } });
    }
  }
  out.events.sort((a, b) => a.at.localeCompare(b.at));
  return out;
}
