import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JourneySchema } from './schemas';

describe('journey files in config/journeys', () => {
  const files = readdirSync('config/journeys').filter((f) => f.endsWith('.json'));

  it.each(files)('%s is valid and its file name matches its id', (file) => {
    const journey = JourneySchema.parse(JSON.parse(readFileSync(`config/journeys/${file}`, 'utf8')));
    expect(`${journey.id}.json`).toBe(file);
  });
});
