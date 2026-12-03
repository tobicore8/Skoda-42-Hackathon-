import { describe, expect, it } from 'vitest';
import { quizScore } from './quizScore';

const q = (correct: number) => ({ correct });

describe('quizScore', () => {
  it('is the share of correct answers', () => {
    expect(quizScore([q(1), q(0), q(2), q(1)], [1, 0, 0, 0])).toBe(0.5);
  });

  it('is 1 when every answer is right', () => {
    expect(quizScore([q(1), q(0)], [1, 0])).toBe(1);
  });

  it('counts unanswered questions as wrong', () => {
    expect(quizScore([q(1), q(0)], [1])).toBe(0.5);
  });

  it('is 0 for a quiz without questions', () => {
    expect(quizScore([], [])).toBe(0);
  });
});
