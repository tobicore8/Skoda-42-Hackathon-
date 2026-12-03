import { describe, expect, it } from 'vitest';
import { STEPS } from './content';
import { evaluateFeedback } from './rules';

describe('feedback coach scoring', () => {
  it('starts both meters empty', () => {
    expect(evaluateFeedback([])).toEqual({ clarity: 0, trust: 0, score: 0 });
  });

  it('reaches full score for specific, constructive feedback at every step', () => {
    const choices = [STEPS[0].choices[1], STEPS[1].choices[0], STEPS[2].choices[2]];
    expect(evaluateFeedback(choices)).toEqual({ clarity: 1, trust: 1, score: 1 });
  });

  it('changes clarity and trust independently as new phrases are chosen', () => {
    const observation = STEPS[0].choices[1];
    const impact = STEPS[1].choices[2];
    const next = STEPS[2].choices[0];
    expect(evaluateFeedback([observation, impact])).toEqual({ clarity: 1, trust: 0.5, score: 0.75 });
    expect(evaluateFeedback([observation, impact, next])).toEqual({ clarity: 2 / 3, trust: 0.5, score: 7 / 12 });
  });
});
