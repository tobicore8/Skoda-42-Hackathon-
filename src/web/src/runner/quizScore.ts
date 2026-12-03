/** Share of questions answered correctly, 0..1. Missing answers count as wrong. */
export function quizScore(questions: { correct: number }[], answers: number[]): number {
  if (questions.length === 0) return 0;
  const right = questions.filter((q, i) => answers[i] === q.correct).length;
  return right / questions.length;
}
