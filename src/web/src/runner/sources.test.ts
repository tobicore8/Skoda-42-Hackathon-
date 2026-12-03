import { describe, expect, it, vi } from 'vitest';
import { fetchSourceLabels } from '../api';
import { loadLabels, sourceLabels } from './SourceList';

vi.mock('../api', () => ({ fetchSourceLabels: vi.fn() }));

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

describe('loadLabels', () => {
  it('asks again after an empty map or an error, and keeps a filled map', async () => {
    const fetch = vi.mocked(fetchSourceLabels);
    fetch.mockResolvedValueOnce({});
    expect(await loadLabels()).toEqual({});
    fetch.mockRejectedValueOnce(new Error('offline'));
    expect(await loadLabels()).toEqual({});
    fetch.mockResolvedValueOnce({ 'a/slide-1': 'A, slide 1' });
    expect(await loadLabels()).toEqual({ 'a/slide-1': 'A, slide 1' });
    expect(await loadLabels()).toEqual({ 'a/slide-1': 'A, slide 1' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
