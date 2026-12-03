// Game rules for "Build Your Dream Team". Pure functions, no React, so they can be unit tested.
// Composition: does the team cover the project's skills, with a mix of experience and personalities?
// Delegation: does each task go to someone who can do it?
// Development: does at least one person grow in a stretch task, with an expert teammate as mentor?
import type { L10n } from '../../../../shared/types';

export type Skill = 'tech' | 'plan' | 'people' | 'ideas';
export const SKILLS: Skill[] = ['tech', 'plan', 'people', 'ideas'];
export type Level = 'junior' | 'mid' | 'senior';
export const LEVELS: Level[] = ['junior', 'mid', 'senior'];
export type Personality = 'driver' | 'analyst' | 'connector' | 'creator';
export const PERSONALITIES: Personality[] = ['driver', 'analyst', 'connector', 'creator'];

export const TEAM_SIZE = 4;
export const MAX_SKILL = 3;

export interface Candidate {
  id: string;
  name: string;                       // invented first name
  role: L10n;
  level: Level;
  personality: Personality;
  skills: Record<Skill, number>;      // 0..3
  growth: Skill;                      // the skill this person wants to grow in
}

export interface Task { id: string; skill: Skill; title: L10n }

export interface Project {
  title: L10n;
  brief: L10n;
  needs: Record<Skill, number>;       // team total needed per skill
  tasks: Task[];                      // one per team member
}

/** Team total per skill. */
export function teamSkills(team: Candidate[]): Record<Skill, number> {
  const sum = { tech: 0, plan: 0, people: 0, ideas: 0 };
  for (const c of team) for (const s of SKILLS) sum[s] += c.skills[s];
  return sum;
}

/** 0..1: how much of the needed skill the team brings. Extra skill above the need does not count. */
export function coverage(project: Project, team: Candidate[]): number {
  const have = teamSkills(team);
  const need = SKILLS.reduce((n, s) => n + project.needs[s], 0);
  return need === 0 ? 1 : SKILLS.reduce((n, s) => n + Math.min(have[s], project.needs[s]), 0) / need;
}

export const experienceMix = (team: Candidate[]) => new Set(team.map((c) => c.level)).size / LEVELS.length;
export const personalityMix = (team: Candidate[]) =>
  new Set(team.map((c) => c.personality)).size / Math.min(PERSONALITIES.length, TEAM_SIZE);

/** 0..1, the average of coverage, experience mix and personality mix. */
export function composition(project: Project, team: Candidate[]) {
  const parts = { coverage: coverage(project, team), experience: experienceMix(team), personality: personalityMix(team) };
  return { ...parts, score: (parts.coverage + parts.experience + parts.personality) / 3 };
}

/** taskId -> candidateId */
export type Assignment = Record<string, string>;

export type Fit =
  | { kind: 'expert' | 'solid' | 'weak'; points: number }
  | { kind: 'stretch'; points: number; mentor: Candidate }   // growth task with an expert teammate as mentor
  | { kind: 'unsupported'; points: number };                  // growth task, but nobody can coach

/** How well one person fits one task inside this team. */
export function fit(person: Candidate, task: Task, team: Candidate[]): Fit {
  const skill = person.skills[task.skill];
  if (person.growth === task.skill && skill >= 1) {
    const mentor = team.find((c) => c.id !== person.id && c.skills[task.skill] === MAX_SKILL);
    // With a mentor the stretch delivers like an expert and the person grows.
    return mentor ? { kind: 'stretch', points: MAX_SKILL, mentor } : { kind: 'unsupported', points: skill };
  }
  if (skill >= MAX_SKILL) return { kind: 'expert', points: skill };
  return { kind: skill >= 2 ? 'solid' : 'weak', points: skill };
}

/** Swaps when the person already has another task, so every person keeps at most one task. */
export function assign(current: Assignment, taskId: string, personId: string): Assignment {
  const next = { ...current };
  const previousTask = Object.keys(next).find((id) => next[id] === personId);
  const previousPerson = next[taskId];
  if (previousTask && previousTask !== taskId) {
    if (previousPerson) next[previousTask] = previousPerson;
    else delete next[previousTask];
  }
  next[taskId] = personId;
  return next;
}

export const isComplete = (project: Project, a: Assignment) => project.tasks.every((t) => a[t.id] !== undefined);

export function delegation(project: Project, team: Candidate[], a: Assignment) {
  const byId = new Map(team.map((c) => [c.id, c]));
  const fits = project.tasks.map((task) => {
    const person = byId.get(a[task.id] ?? '');
    return { task, person, fit: person ? fit(person, task, team) : ({ kind: 'weak', points: 0 } as Fit) };
  });
  const delivery = fits.reduce((n, f) => n + f.fit.points, 0) / (project.tasks.length * MAX_SKILL);
  const growth = fits.some((f) => f.fit.kind === 'stretch') ? 1 : fits.some((f) => f.fit.kind === 'unsupported') ? 0.5 : 0;
  return { fits, delivery, growth };
}

export const WEIGHTS = { composition: 0.4, delivery: 0.4, growth: 0.2 };

export function result(project: Project, team: Candidate[], a: Assignment) {
  const comp = composition(project, team);
  const del = delegation(project, team, a);
  const score = WEIGHTS.composition * comp.score + WEIGHTS.delivery * del.delivery + WEIGHTS.growth * del.growth;
  return { composition: comp, ...del, score: Math.round(score * 100) / 100 };
}

export type Verdict = 'great' | 'good' | 'retry';
export const verdict = (score: number): Verdict => (score >= 0.85 ? 'great' : score >= 0.6 ? 'good' : 'retry');

/** Feedback for the debrief, most important first. Text comes from i18n keys with {name}, {skill} placeholders. */
export type Insight =
  | { kind: 'gap'; skill: Skill }
  | { kind: 'noSenior' } | { kind: 'noJunior' } | { kind: 'sameLevel' }
  | { kind: 'samePersonality'; personality: Personality }
  | { kind: 'mixGood' }
  | { kind: 'stretch'; name: string; mentor: string; skill: Skill }
  | { kind: 'unsupported'; name: string; skill: Skill }
  | { kind: 'hoarding'; expert: string; junior: string; skill: Skill }
  | { kind: 'misfit'; name: string; skill: Skill };

export function insights(project: Project, team: Candidate[], a: Assignment): Insight[] {
  const out: Insight[] = [];
  const have = teamSkills(team);
  for (const s of SKILLS) if (have[s] < project.needs[s]) out.push({ kind: 'gap', skill: s });

  const levels = new Set(team.map((c) => c.level));
  if (levels.size === 1) out.push({ kind: 'sameLevel' });
  else {
    if (!levels.has('senior')) out.push({ kind: 'noSenior' });
    if (!levels.has('junior')) out.push({ kind: 'noJunior' });
  }
  const seen = new Set<Personality>();
  for (const c of team) {
    if (seen.has(c.personality)) { out.push({ kind: 'samePersonality', personality: c.personality }); break; }
    seen.add(c.personality);
  }
  if (out.length === 0) out.push({ kind: 'mixGood' });

  const { fits } = delegation(project, team, a);
  for (const { task, person, fit: f } of fits) {
    if (!person) continue;
    if (f.kind === 'stretch') out.push({ kind: 'stretch', name: person.name, mentor: f.mentor.name, skill: task.skill });
    if (f.kind === 'unsupported') out.push({ kind: 'unsupported', name: person.name, skill: task.skill });
    if (f.kind === 'weak') out.push({ kind: 'misfit', name: person.name, skill: task.skill });
    // The expert kept the task although a teammate wanted to grow in it and could learn from them.
    if (f.kind === 'expert' && !fits.some((x) => x.fit.kind === 'stretch')) {
      const learner = team.find((c) => c.id !== person.id && c.growth === task.skill && c.skills[task.skill] >= 1);
      if (learner) out.push({ kind: 'hoarding', expert: person.name, junior: learner.name, skill: task.skill });
    }
  }
  return out;
}

export const isPositive = (i: Insight) => i.kind === 'mixGood' || i.kind === 'stretch';
