type Rating = 0 | 1 | 2;

export interface FeedbackRating {
  clarity: Rating;
  trust: Rating;
}

export function evaluateFeedback(choices: readonly FeedbackRating[]) {
  const capacity = choices.length * 2;
  if (!capacity) return { clarity: 0, trust: 0, score: 0 };
  const clarity = choices.reduce((sum, choice) => sum + choice.clarity, 0);
  const trust = choices.reduce((sum, choice) => sum + choice.trust, 0);

  return { clarity: clarity / capacity, trust: trust / capacity, score: (clarity + trust) / (capacity * 2) };
}
