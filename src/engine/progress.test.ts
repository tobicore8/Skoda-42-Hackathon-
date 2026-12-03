import { describe, expect, it } from 'vitest';
import { recordCompletion } from './progress';
import { emptyProgress } from './unlock';

describe('recordCompletion', () => {
  const now = new Date('2026-12-03T12:00:00.000Z');

  it('stores time, score and rating under the mission id without changing the input', () => {
    const before = emptyProgress('u', 'j');
    const after = recordCompletion(before, 'quiz-1', { seconds: 42, score: 0.5, rating: 1 }, now);
    expect(after.completed['quiz-1']).toEqual({ at: '2026-12-03T12:00:00.000Z', seconds: 42, score: 0.5, rating: 1 });
    expect(before.completed).toEqual({});
  });

  it('replaces an earlier result when a mission is done again', () => {
    const once = recordCompletion(emptyProgress('u', 'j'), 'quiz-1', { seconds: 10, score: 0.2 }, now);
    const twice = recordCompletion(once, 'quiz-1', { seconds: 20, score: 0.9 }, now);
    expect(twice.completed['quiz-1']).toMatchObject({ seconds: 20, score: 0.9 });
  });

  it('leaves out score and rating when they are not given', () => {
    const p = recordCompletion(emptyProgress('u', 'j'), 'a', { seconds: 5 }, now);
    expect(Object.keys(p.completed.a)).toEqual(['at', 'seconds']);
  });
});
