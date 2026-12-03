import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findPart } from '../../../../modules/boot-wasser/parts';
import { hasScenarioPack } from './ScenarioRenderer';

describe('scenario missions', () => {
  it('every scenario mission in config/journeys has a player', () => {
    const missions = readdirSync('config/journeys').filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`config/journeys/${f}`, 'utf8')).missions)
      .filter((m: { type: string }) => m.type === 'scenario');
    for (const { id, config } of missions) {
      const playable = hasScenarioPack(config.packId) || findPart(config.packId, config.role, config.chapterId) !== null;
      expect(playable, id).toBe(true);
    }
  });
});
