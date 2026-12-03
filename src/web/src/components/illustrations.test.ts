import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { illustrationSrc, type IllustrationName } from './Illustration';

// Exact palette hex values from DESIGN.md sections 2.1 and 2.2.
const PALETTE = new Set([
  '#0E3A2F', '#78FAAE', '#72E3A1', '#31694B', '#E8FFF1',
  '#FFFFFF', '#000000', '#F4F5F5', '#EEF0F0', '#E5EBE8',
  '#5A6466', '#CACECF', '#DC1111', '#A85A00', '#FAEB67',
  '#F7B046', '#1ED4DF',
]);

const FILES: IllustrationName[] = ['login-hero', 'empty-journeys', 'empty-answer', 'duck', 'level-intro', 'level-passed'];
const DIR = resolve(import.meta.dirname, '../../public/illustrations');
const MAX_BYTES = 30 * 1024;

describe('flat illustrations (#87)', () => {
  it.each(FILES)('%s.svg follows DESIGN.md palette, size and flat-vector rules', (name) => {
    const file = resolve(DIR, `${name}.svg`);
    const size = statSync(file).size;
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThan(MAX_BYTES);

    const svg = readFileSync(file, 'utf8');
    expect(svg).not.toMatch(/linearGradient|radialGradient/i);
    expect(svg).not.toMatch(/\bstroke=/i);

    const hexes = [...svg.matchAll(/#[0-9a-fA-F]{3,6}\b/g)].map((m) => m[0].toUpperCase());
    expect(hexes.length).toBeGreaterThan(0);
    for (const hex of hexes) {
      expect(PALETTE.has(hex), `unexpected colour ${hex} in ${name}.svg`).toBe(true);
    }

    const nonWhite = new Set(hexes.filter((h) => h !== '#FFFFFF'));
    expect(nonWhite.size).toBeLessThanOrEqual(3);
  });

  it('builds public illustration URLs cleanly', () => {
    expect(illustrationSrc('login-hero')).toBe('/illustrations/login-hero.svg');
    expect(illustrationSrc('duck')).toBe('/illustrations/duck.svg');
  });
});
