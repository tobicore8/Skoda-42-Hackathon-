import { describe, expect, it } from 'vitest';
import { JourneySchema } from '../../../shared/schemas';
import type { Journey } from '../../../shared/types';
import {
  addMission, locate, MISSION_TYPES, moveLevel, moveTo, moveWithin, removeMission, templateFor, toggleHidden, uniqueId, updateMission,
} from './journeyEdit';

const l = (t: string) => ({ en: t, cs: t });
const base = JourneySchema.parse({
  id: 'j', title: l('J'),
  levels: [
    { id: 'l1', title: l('L1'), missionIds: ['a', 'b'], finalTest: { missionIds: ['t1'], passScore: 0.7, onFail: 'retry' } },
    { id: 'l2', title: l('L2'), missionIds: ['c'], finalTest: { missionIds: ['t2'], passScore: 0.7, onFail: 'retry' } },
  ],
  missions: ['a', 'b', 'c', 't1', 't2'].map((id) => ({ ...templateFor('article', id), ...(id === 'c' ? { requires: ['b'] } : {}) })),
}) as Journey;

describe('templates', () => {
  it.each(MISSION_TYPES)('a new %s mission is valid', (type) => {
    const journey = addMission(base, templateFor(type, 'new'), { level: 0, list: 'lessons' });
    expect(JourneySchema.safeParse(journey).success).toBe(true);
  });
});

describe('moving', () => {
  it('moves up and down inside a list and stops at the ends', () => {
    const where = { level: 0, list: 'lessons' } as const;
    expect(moveWithin(base, where, 0, 1).levels[0].missionIds).toEqual(['b', 'a']);
    expect(moveWithin(base, where, 0, -1)).toBe(base);
  });

  it('moves a mission to another level and list', () => {
    const moved = moveTo(base, 'a', { level: 1, list: 'test' });
    expect(moved.levels[0].missionIds).toEqual(['b']);
    expect(moved.levels[1].finalTest.missionIds).toEqual(['t2', 'a']);
    expect(locate(moved, 'a')).toEqual({ level: 1, list: 'test', index: 1 });
  });

  it('reorders levels', () => {
    expect(moveLevel(base, 0, 1).levels.map((x) => x.id)).toEqual(['l2', 'l1']);
  });

  it('does not change the input', () => {
    const copy = JSON.stringify(base);
    moveTo(base, 'a', { level: 1, list: 'lessons' });
    removeMission(base, 'b');
    expect(JSON.stringify(base)).toBe(copy);
  });
});

describe('editing', () => {
  it('removes a mission everywhere including requires', () => {
    const next = removeMission(base, 'b');
    expect(next.missions.map((m) => m.id)).not.toContain('b');
    expect(next.levels[0].missionIds).toEqual(['a']);
    expect(next.missions.find((m) => m.id === 'c')!.requires).toBeUndefined();
  });

  it('hides and shows', () => {
    const hidden = toggleHidden(base, 'a');
    expect(hidden.missions.find((m) => m.id === 'a')!.hidden).toBe(true);
    expect(toggleHidden(hidden, 'a').missions.find((m) => m.id === 'a')!.hidden).toBe(false);
  });

  it('renames an id and follows the references', () => {
    const renamed = updateMission(base, 'b', { ...templateFor('article', 'b2') });
    expect(renamed.levels[0].missionIds).toEqual(['a', 'b2']);
    expect(renamed.missions.find((m) => m.id === 'c')!.requires).toEqual(['b2']);
  });

  it('finds a free id', () => {
    expect(uniqueId(base, 'a')).toBe('a-2');
    expect(uniqueId(base, 'z')).toBe('z');
  });
});
