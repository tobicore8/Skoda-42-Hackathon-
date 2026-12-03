import { describe, expect, it } from 'vitest';
import { advance, choose, startChapter } from './engine';
import { readdirSync, readFileSync } from 'node:fs';
import { findPart, missionChapter, partsOf, ROLES, scoreFor } from './pack';
import { CHAPTERS } from './scenarios';
import type { GameState } from './types';

const state = (patch: Partial<GameState>): GameState => ({
  chapterId: 'x', index: 0, metrics: { team: 5, standing: 5, result: 5 }, energy: 0, flags: [], pending: [],
  history: [], arrivals: [], capsized: false, finished: true, timeline: [], ...patch,
});

describe('boot-wasser pack', () => {
  it('offers only roles of the target group: team lead and Meister', () => {
    expect(Object.keys(ROLES).sort()).toEqual(['meister', 'team-lead']);
    for (const chapter of Object.values(ROLES)) expect(CHAPTERS.find((c) => c.id === chapter)?.level).toBe('first_line');
  });

  it('splits a chapter into parts of at most 3 scenarios, evenly', () => {
    expect(partsOf(['a', 'b', 'c', 'd', 'e', 'f', 'g']).map((p) => p.length)).toEqual([3, 2, 2]);
    expect(partsOf(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']).map((p) => p.length)).toEqual([3, 3, 3]);
    expect(partsOf(['a', 'b'])).toEqual([['a', 'b']]);
  });

  it('builds the part named by chapterId, with Energy for its scenarios only', () => {
    const one = missionChapter('meister', 'chapter-1', 'en');
    const two = missionChapter('meister', 'chapter-2', 'en');
    expect(one.scenarios.map((s) => s.id)).toEqual(['s20', 's21', 's22']);
    expect(two.scenarios[0].id).toBe('s23');
    expect(one.energy).toBe(6);
    expect(one.environment).toBe('shopfloor');
  });

  it('uses the Czech texts', () => {
    expect(missionChapter('meister', 'chapter-1', 'cs').scenarios[0].title).not.toBe(missionChapter('meister', 'chapter-1', 'en').scenarios[0].title);
  });

  it('finds a part only for the boot-wasser pack', () => {
    expect(findPart('boot-wasser', 'meister', 'chapter-1')?.scenarios).toEqual(['s20', 's21', 's22']);
    expect(findPart('other-pack', 'meister', 'chapter-1')).toBeNull();
    expect(findPart('boot-wasser', 'meister', 'chapter-0')).toBeNull();
    expect(findPart('boot-wasser', 'toString', 'chapter-1')).toBeNull();
  });

  it('can play every scenario mission in config/journeys', () => {
    const missions = readdirSync('config/journeys').filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`config/journeys/${f}`, 'utf8')).missions)
      // Packs with their own player (for example 'leadership-dilemma') are not Boot & Wasser parts.
      .filter((m: { type: string; config: { packId: string } }) => m.type === 'scenario' && m.config.packId === 'boot-wasser');
    expect(missions.length).toBeGreaterThan(0);
    for (const { id, config } of missions) expect(findPart(config.packId, config.role, config.chapterId), id).not.toBeNull();
  });

  it('rejects an unknown role or part', () => {
    expect(() => missionChapter('teamsprecher', 'chapter-1', 'en')).toThrow();
    expect(() => missionChapter('meister', 'chapter-9', 'en')).toThrow();
    expect(() => missionChapter('meister', 'one', 'en')).toThrow();
  });

  it('scores a survived boat from 0.5 up and a capsized one below 0.5', () => {
    expect(scoreFor(state({ metrics: { team: 10, standing: 10, result: 10 } }))).toBe(1);
    expect(scoreFor(state({ metrics: { team: 5, standing: 5, result: 5 } }))).toBe(0.75);
    expect(scoreFor(state({ metrics: { team: 1, standing: 1, result: 1 } }))).toBeGreaterThanOrEqual(0.5);
    expect(scoreFor(state({ capsized: true, metrics: { team: 0, standing: 8, result: 8 } }))).toBe(0.25);
  });

  it('plays a whole part with the engine', () => {
    const chapter = missionChapter('team-lead', 'chapter-1', 'en');
    let game = startChapter(chapter).state;
    while (!game.finished && !game.capsized) {
      const scenario = chapter.scenarios[game.index];
      game = choose(game, chapter, scenario.options[0].id);
      if (!game.capsized) game = advance(game, chapter).state;
    }
    expect(scoreFor(game)).toBeGreaterThan(0);
  });
});
