// Quiz mission (#11): one question at a time, feedback and explanation right after the answer.
import { useState } from 'react';
import { l10n, t } from '../i18n';
import type { RendererProps } from './pick';
import { quizScore } from './quizScore';

export function QuizRenderer({ mission, onComplete }: RendererProps<'quiz'>) {
  const { questions } = mission.config;
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const question = questions[index];
  const picked = answers[index];
  const answered = picked !== undefined;
  const last = index === questions.length - 1;
  const progress = t('quiz.progress').replace('{n}', String(index + 1)).replace('{total}', String(questions.length));

  return (
    <div className="quiz">
      <p className="muted">{progress}</p>
      <fieldset className="quiz-options" disabled={answered}>
        <legend><strong>{l10n(question.q)}</strong></legend>
        {question.options.map((option, i) => {
          const state = !answered ? '' : i === question.correct ? ' correct' : i === picked ? ' wrong' : '';
          return (
            <button key={i} type="button" className={`quiz-option${state}`} aria-pressed={i === picked}
              onClick={() => setAnswers([...answers.slice(0, index), i])}>
              {state === ' correct' ? '✓ ' : state === ' wrong' ? '✗ ' : ''}{l10n(option)}
            </button>
          );
        })}
      </fieldset>
      {/* Status region stays mounted so screen readers announce the feedback. */}
      <div role="status">{answered && (
        <div className="notice">
          <p><strong>{t(picked === question.correct ? 'quiz.correct' : 'quiz.wrong')}</strong></p>
          <p>{l10n(question.explain)}</p>
          {last ? (
            <button type="button" className="button" autoFocus onClick={() => onComplete({ score: quizScore(questions, answers) })}>
              {t('quiz.finish')}
            </button>
          ) : (
            <button type="button" className="button" autoFocus onClick={() => setIndex(index + 1)}>{t('quiz.next')}</button>
          )}
        </div>
      )}</div>
    </div>
  );
}
