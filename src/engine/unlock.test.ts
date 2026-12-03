import { describe, expect, it } from 'vitest';
import { JourneySchema } from '../shared/schemas';
import type { Journey, Mission, Progress } from '../shared/types';
import { emptyProgress, journeyState, leaderView, levelsWithoutTest, missionStatus } from './unlock';

const l = (en: string) => ({ en, cs: en });
const article = (id: string, extra: Partial<Mission> = {}): Mission => ({
  id, type: 'article', topic: 'team', title: l(id), summary: l(id), xp: 10, estMinutes: 2,
  config: { body: l('text') }, ...extra,
} as Mission);

// Two levels: a1 -> a2 -> a3 (a3 hidden), test t1; level 2: b1 (requires a2), test t2.
const journey: Journey = JourneySchema.parse({
  id: 'j', title: l('J'),
  levels: [
    { id: 'l1', title: l('L1'), missionIds: ['a1', 'a2', 'a3'], finalTest: { missionIds: ['t1'], passScore: 0.7, onFail: 'retry' } },
    { id: 'l2', title: l('L2'), missionIds: ['b1'], finalTest: { missionIds: ['t2'], passScore: 0.7, onFail: 'retry' }, requiresLevels: ['l1'] },
  ],
  missions: [article('a1'), article('a2'), article('a3', { hidden: true }), article('t1'), article('b1', { requires: ['a2'] }), article('t2')],
});

const progress = (done: string[], levelResults: Progress['levelResults'] = {}): Progress => ({
  ...emptyProgress('u', 'j'),
  completed: Object.fromEntries(done.map((id) => [id, { at: '2026-12-03T10:00:00Z', seconds: 60 }])),
  levelResults,
});
const passed = { score: 1, passed: true, attempts: 1 };

describe('missionStatus', () => {
  it('opens only the first mission of the first level at the start', () => {
    const p = progress([]);
    expect(missionStatus(journey, p, 'a1')).toBe('available');
    expect(missionStatus(journey, p, 'a2')).toBe('locked');
    expect(missionStatus(journey, p, 'b1')).toBe('locked');
  });

  it('unlocks the next mission when the previous one is done', () => {
    const p = progress(['a1']);
    expect(missionStatus(journey, p, 'a1')).toBe('done');
    expect(missionStatus(journey, p, 'a2')).toBe('available');
  });

  it('skips hidden missions: they are never shown and do not block the level', () => {
    const p = progress(['a1', 'a2']);
    expect(missionStatus(journey, p, 'a3')).toBe('hidden');
    expect(missionStatus(journey, p, 't1')).toBe('available');
  });

  it('treats drafts like hidden missions, and published like normal ones', () => {
    const j = structuredClone(journey);
    j.missions.find((m) => m.id === 'a2')!.status = 'draft';
    j.missions.find((m) => m.id === 'a1')!.status = 'published';
    const p = progress(['a1']);
    expect(missionStatus(j, p, 'a2')).toBe('hidden');
    expect(missionStatus(j, p, 't1')).toBe('available');
    expect(journeyState(j, p).levels[0].missions.map((m) => m.id)).toEqual(['a1']);
  });

  it('does not let a draft or hidden mission in requires block a mission', () => {
    const j = structuredClone(journey);
    j.missions.find((m) => m.id === 'b1')!.requires = ['a2', 'a3'];
    j.missions.find((m) => m.id === 'a2')!.status = 'draft';
    expect(missionStatus(j, progress(['a1', 't1'], { l1: passed }), 'b1')).toBe('available');
  });

  it('opens the final test only when every visible mission of the level is done', () => {
    expect(missionStatus(journey, progress(['a1']), 't1')).toBe('locked');
    expect(missionStatus(journey, progress(['a1', 'a2']), 't1')).toBe('available');
  });

  it('keeps the next level locked until the previous level test is passed', () => {
    const done = ['a1', 'a2', 't1'];
    expect(missionStatus(journey, progress(done), 'b1')).toBe('locked');
    expect(missionStatus(journey, progress(done, { l1: { score: 0.5, passed: false, attempts: 1 } }), 'b1')).toBe('locked');
    expect(missionStatus(journey, progress(done, { l1: passed }), 'b1')).toBe('available');
  });

  it('defaults to the previous level as the gate when requiresLevels is missing', () => {
    const noGate: Journey = { ...journey, levels: journey.levels.map(({ requiresLevels: _r, ...lv }) => lv) };
    expect(missionStatus(noGate, progress(['a1', 'a2', 't1']), 'b1')).toBe('locked');
    expect(missionStatus(noGate, progress(['a1', 'a2', 't1'], { l1: passed }), 'b1')).toBe('available');
  });

  it('keeps a mission locked while one of its requires is not done', () => {
    // b1 is first in level 2 and the level is open, but it requires a2.
    const p: Progress = { ...progress(['a1', 't1'], { l1: passed }) };
    expect(missionStatus(journey, p, 'b1')).toBe('locked');
  });

  it('reports unknown and orphan missions', () => {
    expect(missionStatus(journey, progress([]), 'nope')).toBe('unknown');
    const orphan: Journey = { ...journey, missions: [...journey.missions, article('loose')] };
    expect(missionStatus(orphan, progress([]), 'loose')).toBe('unknown');
  });
});

describe('journeyState', () => {
  it('summarises each level', () => {
    const s = journeyState(journey, progress(['a1', 'a2']));
    expect(s.levels.map((lv) => lv.status)).toEqual(['test', 'locked']);
    expect(s.levels[0].missions).toEqual([{ id: 'a1', status: 'done' }, { id: 'a2', status: 'done' }]);
    expect(s.levels[0].test).toEqual([{ id: 't1', status: 'available' }]);
    expect(s.next).toBe('t1');
  });

  it('marks levels open, passed, and gives no next mission at the end', () => {
    expect(journeyState(journey, progress([])).levels[0].status).toBe('open');
    const s = journeyState(journey, progress(['a1', 'a2', 't1', 'b1', 't2'], { l1: passed, l2: passed }));
    expect(s.levels.map((lv) => lv.status)).toEqual(['passed', 'passed']);
    expect(s.next).toBeNull();
  });

  it('unlocks every visible mission and level in development mode', () => {
    const s = journeyState(journey, progress([]), { unlockAll: true });
    expect(s.levels.map((level) => level.status)).toEqual(['open', 'open']);
    expect(s.levels.flatMap((level) => [...level.missions, ...level.test]).every((mission) => mission.status === 'available')).toBe(true);
    expect(missionStatus(journey, progress([]), 'b1', { unlockAll: true })).toBe('available');
    expect(missionStatus(journey, progress([]), 'a3', { unlockAll: true })).toBe('hidden');
  });
});

describe('personalization by audience', () => {
  const personal: Journey = JourneySchema.parse({
    id: 'j', title: l('J'),
    levels: [{ id: 'l1', title: l('L1'), missionIds: ['a', 'shop', 'b'], finalTest: { missionIds: ['t'], passScore: 0.7, onFail: 'retry' } }],
    missions: [
      article('a'),
      article('shop', { audience: { environment: ['production'] } }),
      article('b', { requires: ['shop'], audience: { experience: ['first', 'experienced'] } }),
      article('t'),
    ],
  });
  const ids = (p: Progress) => journeyState(personal, p).levels[0].missions.map((m) => m.id);

  it('leaves out missions that do not match the profile', () => {
    expect(ids(progress([]))).toEqual(['a', 'b']);
    expect(ids({ ...progress([]), profile: { experience: 'first', environment: 'production' } })).toEqual(['a', 'shop', 'b']);
  });

  it('does not let a missing mission block those that require it', () => {
    expect(missionStatus(personal, progress(['a']), 'b')).toBe('available');
  });

  it('reports a mission outside the audience as hidden', () => {
    expect(missionStatus(personal, progress([]), 'shop')).toBe('hidden');
  });

  it('shows missions outside the audience in development mode', () => {
    const s = journeyState(personal, progress([]), { unlockAll: true });
    expect(s.levels[0].missions.map((mission) => mission.id)).toEqual(['a', 'shop', 'b']);
    expect(missionStatus(personal, progress([]), 'shop', { unlockAll: true })).toBe('available');
  });
});

describe('leaderView', () => {
  it('removes hidden and draft missions from missions, lessons and final tests', () => {
    const j = structuredClone(journey);
    j.missions.find((m) => m.id === 't2')!.status = 'draft';
    j.missions.find((m) => m.id === 'b1')!.requires = ['a2', 'a3'];
    const view = leaderView(j);
    expect(view.missions.find((m) => m.id === 'b1')!.requires).toEqual(['a2']);
    expect(view.missions.map((m) => m.id)).toEqual(['a1', 'a2', 't1', 'b1']);
    expect(view.levels[0].missionIds).toEqual(['a1', 'a2']);
    expect(view.levels[1].finalTest.missionIds).toEqual([]);
    expect(j.missions).toHaveLength(6); // input untouched
  });
});

describe('levelsWithoutTest', () => {
  it('lists levels whose final test has no shown mission', () => {
    expect(levelsWithoutTest(journey)).toEqual([]);
    const j = structuredClone(journey);
    j.missions.find((m) => m.id === 't2')!.status = 'draft';
    j.levels[0].finalTest.missionIds = ['a3', 'missing'];
    expect(levelsWithoutTest(j)).toEqual(['l1', 'l2']);
  });
});

describe('levelsWithoutTest and personalization', () => {
  it('flags a level whose test is empty for one profile', () => {
    const l = (en: string) => ({ en, cs: en });
    const m = (id: string, audience?: object) => ({ id, type: 'article', topic: 'hr', title: l(id), summary: l(id), xp: 10, estMinutes: 2, config: { body: l('x') }, ...(audience ? { audience } : {}) });
    const journey = JourneySchema.parse({
      id: 'j', title: l('J'),
      levels: [
        { id: 'ok', title: l('A'), missionIds: ['a'], finalTest: { missionIds: ['t'], passScore: 0.7, onFail: 'retry' } },
        { id: 'office-only', title: l('B'), missionIds: ['b'], finalTest: { missionIds: ['to'], passScore: 0.7, onFail: 'retry' } },
      ],
      missions: [m('a'), m('t'), m('b'), m('to', { environment: ['office'] })],
    });
    expect(levelsWithoutTest(journey)).toEqual(['office-only']);
  });

  it('checks only the profiles the journey is meant for', () => {
    const l = (en: string) => ({ en, cs: en });
    const m = (id: string, audience?: object) => ({ id, type: 'article', topic: 'hr', title: l(id), summary: l(id), xp: 10, estMinutes: 2, config: { body: l('x') }, ...(audience ? { audience } : {}) });
    const journey = JourneySchema.parse({
      id: 'j', title: l('J'), audience: { environment: ['production'] },
      levels: [{ id: 'shop', title: l('A'), missionIds: ['a'], finalTest: { missionIds: ['t'], passScore: 0.7, onFail: 'retry' } }],
      missions: [m('a'), m('t', { environment: ['production'] })],
    });
    expect(levelsWithoutTest(journey)).toEqual([]);
  });
});
