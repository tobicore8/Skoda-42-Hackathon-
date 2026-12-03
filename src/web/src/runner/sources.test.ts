import { describe, expect, it } from 'vitest';
import { sourceLabels } from './SourceList';

describe('sourceLabels', () => {
  it('uses the label from knowledge.json and falls back to the id', () => {
    expect(sourceLabels(['a/slide-1', 'b/slide-2'], { 'a/slide-1': 'A, slide 1' })).toEqual(['A, slide 1', 'b/slide-2']);
  });

  it('ignores inherited object keys such as toString', () => {
    expect(sourceLabels(['toString'], {})).toEqual(['toString']);
  });

  it('drops duplicates', () => {
    expect(sourceLabels(['a/slide-1', 'a/slide-1'], {})).toEqual(['a/slide-1']);
  });
});
