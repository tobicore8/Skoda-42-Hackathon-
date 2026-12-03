import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { journeyPath, listJourneys, readJourney, writeJourney } from './storage';

afterEach(() => { vi.restoreAllMocks(); });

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

  it('returns null when the id inside the file does not match the file name', () => {
    const sample = readFileSync('config/journeys/sample.json', 'utf8');
    const dir = dirWith({ 'other.json': sample });
    expect(readJourney(dir, 'other')).toBeNull();
  });

  it('does not list a journey whose id does not match its file name', () => {
    const dir = dirWith({ 'other.json': readFileSync('config/journeys/sample.json', 'utf8') });
    expect(listJourneys(dir).map((j) => j.id)).toEqual(['sample']);
  });

  it('does not list a file whose name is not a valid journey id', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const sample = JSON.parse(readFileSync('config/journeys/sample.json', 'utf8'));
    const dir = dirWith({ 'My_Journey.json': JSON.stringify({ ...sample, id: 'My_Journey' }) });
    expect(listJourneys(dir).map((j) => j.id)).toEqual(['sample']);
  });

  it('warns about a journey file with a level that can never be passed', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sample = JSON.parse(readFileSync('config/journeys/sample.json', 'utf8'));
    sample.id = 'stuck';
    sample.missions.find((m: { id: string }) => m.id === 'quiz-level-1-test').status = 'draft';
    expect(readJourney(dirWith({ 'stuck.json': JSON.stringify(sample) }), 'stuck')?.id).toBe('stuck');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('level-1'));
  });

  it('rejects ids longer than 64 characters', () => {
    expect(journeyPath('d', 'a'.repeat(64))).not.toBeNull();
    expect(journeyPath('d', 'a'.repeat(65))).toBeNull();
    expect(journeyPath('d', '-a')).toBeNull();
  });
});

describe('writeJourney', () => {
  it('writes a new journey without a backup', () => {
    const dir = mkdtempSync(join(tmpdir(), 'journeys-'));
    const sample = JSON.parse(readFileSync('config/journeys/sample.json', 'utf8'));
    writeJourney(dir, { ...sample, id: 'second' });
    expect(readJourney(dir, 'second')?.id).toBe('second');
    expect(readdirSync(dir)).toEqual(['second.json']);
  });

  it('keeps the last version as .bak and leaves no temp file', () => {
    const dir = dirWith({});
    const before = readFileSync(join(dir, 'sample.json'), 'utf8');
    const sample = JSON.parse(before);
    writeJourney(dir, { ...sample, title: { en: 'New', cs: 'Nový' } });
    expect(readJourney(dir, 'sample')?.title.en).toBe('New');
    expect(readFileSync(join(dir, 'sample.json.bak'), 'utf8')).toBe(before);
    expect(existsSync(join(dir, 'sample.json.tmp'))).toBe(false);
    expect(listJourneys(dir).map((j) => j.id)).toEqual(['sample']);
  });

  it('refuses an unsafe id', () => {
    const dir = dirWith({});
    const sample = JSON.parse(readFileSync(join(dir, 'sample.json'), 'utf8'));
    expect(() => writeJourney(dir, { ...sample, id: '../evil' })).toThrow();
  });
});

describe('progress storage', () => {
  const file = () => join(mkdtempSync(join(tmpdir(), 'progress-')), 'progress.json');

  it('returns null before anything is saved, then the saved progress per user and journey', async () => {
    const { readProgress, writeProgress } = await import('./storage');
    const { emptyProgress } = await import('../engine/unlock');
    const f = file();
    expect(readProgress(f, 'u1', 'sample')).toBeNull();
    writeProgress(f, { ...emptyProgress('u1', 'sample'), xp: 5 });
    writeProgress(f, emptyProgress('u2', 'sample'));
    expect(readProgress(f, 'u1', 'sample')?.xp).toBe(5);
    expect(readProgress(f, 'u2', 'sample')?.xp).toBe(0);
    expect(readProgress(f, 'u1', 'other')).toBeNull();
  });
});
