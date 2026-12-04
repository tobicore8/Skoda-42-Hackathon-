// Checks the committed seed journeys against the contract and the learning design (#17).
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JourneySchema, UNTIMED_MISSION_TYPES } from '../shared/schemas';
import type { Journey } from '../shared/types';

const journey: Journey = JSON.parse(readFileSync('config/journeys/first-90-days.json', 'utf8'));
const byId = new Map(journey.missions.map((m) => [m.id, m]));
const ALL_TYPES = ['article', 'video', 'podcast', 'quiz', 'scenario', 'reflect', 'action',
  'discovery', 'assistant', 'minigame', 'meeting'];
const PROFILES = (['first', 'experienced'] as const).flatMap((experience) =>
  (['office', 'production'] as const).map((environment) => ({ experience, environment })));
type Profile = (typeof PROFILES)[number];
const visibleTo = (p: Profile) => (id: string) => {
  const a = byId.get(id)!.audience;
  return (a?.experience ?? [p.experience]).includes(p.experience) && (a?.environment ?? [p.environment]).includes(p.environment);
};

describe('first-90-days journey', () => {
  it('passes the journey schema', () => {
    expect(JourneySchema.safeParse(journey).error?.issues ?? []).toEqual([]);
  });

  it('keeps levels short for every leader profile, including the extra feedback practice in level 3', () => {
    expect(journey.levels).toHaveLength(3);
    for (const level of journey.levels) {
      for (const p of PROFILES) {
        const visible = level.missionIds.filter(visibleTo(p));
        expect(visible.length, `${level.id} ${p.experience} ${p.environment}`).toBeGreaterThanOrEqual(4);
        const maxTasks = visible.includes('scenario-feedback-coach') ? 6 : 5;
        expect(visible.length, `${level.id} ${p.experience} ${p.environment}`).toBeLessThanOrEqual(maxTasks);
      }
      expect(level.finalTest.missionIds.length, level.id).toBeGreaterThan(0);
      for (const id of level.missionIds) {
        const m = byId.get(id)!;
        if ((UNTIMED_MISSION_TYPES as readonly string[]).includes(m.type)) continue;
        expect(m.estMinutes, id).toBeGreaterThanOrEqual(2);
        expect(m.estMinutes, id).toBeLessThanOrEqual(4);
      }
    }
  });

  it('offers the Culture feedback practice in level 3 to every leader profile', () => {
    const id = 'scenario-feedback-coach';
    const level = journey.levels.find((entry) => entry.id === 'level-3');
    expect(level?.missionIds).toContain(id);
    expect(byId.get(id)).toMatchObject({ topic: 'culture', type: 'scenario', config: { packId: 'feedback-coach' } });
    for (const profile of PROFILES) expect(visibleTo(profile)(id)).toBe(true);
  });

  it('shows every mission type to every leader profile and tags every mission with an audience', () => {
    for (const p of PROFILES) {
      const types = new Set(journey.missions.filter((m) => visibleTo(p)(m.id)).map((m) => m.type));
      for (const t of ALL_TYPES) expect(types, `${t} for ${p.experience} ${p.environment}`).toContain(t);
    }
    for (const m of journey.missions) expect(m.audience, m.id).toBeDefined();
  });

  it('has missions only for first-time leaders, only for office and only for production', () => {
    for (const [key, value] of [['experience', 'first'], ['environment', 'office'], ['environment', 'production']] as const) {
      const only = journey.missions.filter((m) => {
        const tags: string[] | undefined = m.audience?.[key];
        return tags?.length === 1 && tags[0] === value;
      });
      expect(only.length, `${key}=${value}`).toBeGreaterThan(0);
    }
  });

  it('places every mission in exactly one level', () => {
    const placed = journey.levels.flatMap((l) => [...l.missionIds, ...l.finalTest.missionIds]);
    expect([...placed].sort()).toEqual(journey.missions.map((m) => m.id).sort());
  });

  it('gives every leader profile a final test in every level', () => {
    for (const level of journey.levels) {
      for (const p of PROFILES) expect(level.finalTest.missionIds.filter(visibleTo(p)).length, `${level.id} ${p.experience} ${p.environment}`).toBeGreaterThan(0);
    }
  });

  it('cites source ids in the knowledge base format, and that exist when knowledge.json was built', () => {
    // data/processed is gitignored, so the existence check runs only after `make ingest`.
    const file = 'data/processed/knowledge.json';
    const ids = existsSync(file)
      ? new Set((JSON.parse(readFileSync(file, 'utf8')).chunks as { id: string }[]).map((c) => c.id))
      : null;
    const known = ids && ids.size > 0 ? ids : null; // an empty ingest has nothing to check against
    for (const m of journey.missions) {
      for (const s of m.sources ?? []) {
        expect(s, m.id).toMatch(/^[a-z0-9-]+\/(slide|narration)-\d+$/);
        if (known) expect(known.has(s), `${m.id}: ${s}`).toBe(true);
      }
    }
  });
});
