import { copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { listJourneys, readJourney } from './storage';

const dirWith = (files: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), 'journeys-'));
  copyFileSync('config/journeys/sample.json', join(dir, 'sample.json'));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body);
  return dir;
};

describe('journey storage', () => {
  it('skips a file that is not valid JSON and still lists the others', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const dir = dirWith({ 'broken.json': '{ not json' });
    expect(listJourneys(dir).map((j) => j.id)).toEqual(['sample']);
  });

  it('returns null for a journey file that is broken or fails the schema', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const dir = dirWith({ 'broken.json': '{ not json', 'invalid.json': '{"id":"invalid"}' });
    expect(readJourney(dir, 'broken')).toBeNull();
    expect(readJourney(dir, 'invalid')).toBeNull();
    expect(readJourney(dir, 'sample')?.id).toBe('sample');
  });
});
