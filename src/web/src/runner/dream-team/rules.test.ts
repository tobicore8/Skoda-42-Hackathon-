import { describe, expect, it } from 'vitest';
import { CANDIDATES, PROJECT, TAKEAWAYS } from './content';
import {
  assign, composition, coverage, fit, insights, isComplete, MAX_SKILL, result, SKILLS, TEAM_SIZE, verdict,
  type Assignment, type Candidate,
} from './rules';

const pick = (...ids: string[]): Candidate[] => ids.map((id) => CANDIDATES.find((c) => c.id === id)!);
const balanced = pick('petra', 'martin', 'lucie', 'jakub');
const bestPlan: Assignment = { measure: 'jakub', plan: 'martin', train: 'lucie', simplify: 'petra' };

describe('composition', () => {
  it('scores a team that covers every skill with mixed levels and personalities as 1', () => {
    expect(composition(PROJECT, balanced)).toEqual({ coverage: 1, experience: 1, personality: 1, score: 1 });
  });

  it('scores a team of experts lower when it lacks a mix, even with every skill covered', () => {
    const seniors = pick('petra', 'hana', 'ondrej', 'lucie');
    expect(coverage(PROJECT, seniors)).toBe(1);
    expect(coverage(PROJECT, pick('petra', 'ondrej', 'jakub', 'martin'))).toBeCloseTo(11 / 12);
    expect(composition(PROJECT, seniors).score).toBeLessThan(composition(PROJECT, balanced).score);
  });
});

describe('fit', () => {
  it('turns a growth task into a full-strength stretch when an expert teammate can mentor', () => {
    const [petra, , , jakub] = balanced;
    expect(fit(jakub, PROJECT.tasks[0], balanced)).toMatchObject({ kind: 'stretch', points: MAX_SKILL, mentor: petra });
  });

  it('keeps a growth task without a mentor at the person\'s own level', () => {
    const team = pick('jakub', 'martin', 'lucie', 'hana');
    expect(fit(team[0], PROJECT.tasks[0], team)).toEqual({ kind: 'unsupported', points: 2 });
  });

  it('rates plain tasks by skill', () => {
    const [petra, martin] = balanced;
    expect(fit(martin, PROJECT.tasks[1], balanced).kind).toBe('expert');
    expect(fit(petra, PROJECT.tasks[3], balanced).kind).toBe('solid');
    expect(fit(martin, PROJECT.tasks[3], balanced)).toEqual({ kind: 'weak', points: 0 });
  });
});

describe('assign', () => {
  it('swaps tasks so every person keeps one task', () => {
    const a = assign(assign({}, 'measure', 'petra'), 'plan', 'martin');
    expect(assign(a, 'plan', 'petra')).toEqual({ measure: 'martin', plan: 'petra' });
  });

  it('moves a person to a free task', () => {
    expect(assign({ measure: 'petra' }, 'plan', 'petra')).toEqual({ plan: 'petra' });
  });

  it('knows when every task has someone', () => {
    expect(isComplete(PROJECT, bestPlan)).toBe(true);
    expect(isComplete(PROJECT, { measure: 'jakub' })).toBe(false);
  });
});

describe('result and insights', () => {
  it('rewards a balanced team that grows a junior with a mentor', () => {
    const r = result(PROJECT, balanced, bestPlan);
    expect(r.growth).toBe(1);
    expect(r.delivery).toBeCloseTo(11 / 12);
    expect(verdict(r.score)).toBe('great');
    expect(insights(PROJECT, balanced, bestPlan)).toEqual([
      { kind: 'mixGood' },
      { kind: 'stretch', name: 'Jakub', mentor: 'Petra', skill: 'tech' },
    ]);
  });

  it('scores lower when the expert keeps the task the junior wanted to learn', () => {
    const expertPlan: Assignment = { measure: 'petra', plan: 'martin', train: 'lucie', simplify: 'jakub' };
    expect(result(PROJECT, balanced, expertPlan).score).toBeLessThan(result(PROJECT, balanced, bestPlan).score);
    expect(insights(PROJECT, balanced, expertPlan)).toContainEqual({ kind: 'hoarding', expert: 'Petra', junior: 'Jakub', skill: 'tech' });
  });

  it('names gaps, missing levels and similar personalities', () => {
    const team = pick('petra', 'hana', 'ondrej', 'martin');
    const found = insights(PROJECT, team, { measure: 'petra', plan: 'martin', train: 'hana', simplify: 'ondrej' });
    expect(found).toContainEqual({ kind: 'gap', skill: 'people' });
    expect(found).toContainEqual({ kind: 'noJunior' });
    expect(found).toContainEqual({ kind: 'samePersonality', personality: 'analyst' });
    expect(found).not.toContainEqual({ kind: 'mixGood' });
    expect(verdict(result(PROJECT, team, {}).score)).toBe('retry');
  });
});

describe('content', () => {
  const filled = (v: { en: string; cs: string }) => v.en.trim() !== '' && v.cs.trim() !== '';

  it('has one task per team member, one per skill, and valid people', () => {
    expect(PROJECT.tasks).toHaveLength(TEAM_SIZE);
    expect(new Set(PROJECT.tasks.map((t) => t.skill))).toEqual(new Set(SKILLS));
    expect(CANDIDATES.length).toBeGreaterThan(TEAM_SIZE);
    expect(new Set(CANDIDATES.map((c) => c.id)).size).toBe(CANDIDATES.length);
    for (const c of CANDIDATES) {
      expect(SKILLS.every((s) => c.skills[s] >= 0 && c.skills[s] <= MAX_SKILL), c.id).toBe(true);
      expect(filled(c.role), c.id).toBe(true);
    }
    expect([PROJECT.title, PROJECT.brief, ...PROJECT.tasks.map((t) => t.title), ...TAKEAWAYS].every(filled)).toBe(true);
  });
});
