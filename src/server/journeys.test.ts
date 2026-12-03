// Checks the committed seed journeys against the contract and the learning design (#17).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JourneySchema, UNTIMED_MISSION_TYPES } from '../shared/schemas';
import type { Journey } from '../shared/types';

const journey: Journey = JSON.parse(readFileSync('config/journeys/first-90-days.json', 'utf8'));
const byId = new Map(journey.missions.map((m) => [m.id, m]));

describe('first-90-days journey', () => {
  it('passes the journey schema', () => {
    expect(JourneySchema.safeParse(journey).error?.issues ?? []).toEqual([]);
  });

  it('has 3 levels of 4 to 5 short tasks and a final test', () => {
    expect(journey.levels).toHaveLength(3);
    for (const level of journey.levels) {
      expect(level.missionIds.length, level.id).toBeGreaterThanOrEqual(4);
      expect(level.missionIds.length, level.id).toBeLessThanOrEqual(5);
      expect(level.finalTest.missionIds.length, level.id).toBeGreaterThan(0);
      for (const id of level.missionIds) {
        const m = byId.get(id)!;
        if ((UNTIMED_MISSION_TYPES as readonly string[]).includes(m.type)) continue;
        expect(m.estMinutes, id).toBeGreaterThanOrEqual(2);
        expect(m.estMinutes, id).toBeLessThanOrEqual(4);
      }
    }
  });

  it('uses every mission type and tags every mission with an audience', () => {
    const types = new Set(journey.missions.map((m) => m.type));
    for (const t of ['article', 'video', 'podcast', 'quiz', 'scenario', 'reflect', 'action',
      'discovery', 'assistant', 'minigame', 'meeting']) {
      expect(types, t).toContain(t);
    }
    for (const m of journey.missions) expect(m.audience, m.id).toBeDefined();
  });

  it('places every mission in exactly one level', () => {
    const placed = journey.levels.flatMap((l) => [...l.missionIds, ...l.finalTest.missionIds]);
    expect([...placed].sort()).toEqual(journey.missions.map((m) => m.id).sort());
  });
});
