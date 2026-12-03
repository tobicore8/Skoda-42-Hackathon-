// Quiz mission (#11): one question at a time, feedback and explanation right after the answer.
import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import type { RendererProps } from '../pick';
import { quizScore } from './quizScore';

export function QuizRenderer({ mission, onComplete }: RendererProps<'quiz'>) {
  const { t, l10n } = useT();
  const { questions } = mission.config;
  const firstOption = useRef<HTMLButtonElement>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const question = questions[index];
  const picked = answers[index];
  const answered = picked !== undefined;
  const right = picked === question.correct;
  const last = index === questions.length - 1;
  // After 'Next question' the focused button unmounts; move focus to the new question's first answer.
  useEffect(() => { if (index > 0) firstOption.current?.focus(); }, [index]);
  const progress = t('quiz.progress').replace('{n}', String(index + 1)).replace('{total}', String(questions.length));

  return (
    <div className="quiz">
      <div className="quiz-track" aria-hidden="true">
        {questions.map((_, i) => <span key={i} className={i < index || (i === index && answered) ? 'done' : ''} />)}
      </div>
      <p className="muted quiz-count">{progress}</p>
      <fieldset className="quiz-options" disabled={answered}>
        <legend className="quiz-question">{l10n(question.q)}</legend>
        {question.options.map((option, i) => {
          const isCorrect = answered && i === question.correct;
          const isWrong = answered && i === picked && !right;
          // State is shown by a mark and a text tag as well as by colour.
          const state = isCorrect ? (right ? ' correct celebrate' : ' correct') : isWrong ? ' wrong' : '';
          return (
            <button key={i} ref={i === 0 ? firstOption : undefined} type="button" className={`quiz-option${state}`} aria-pressed={i === picked}
              onClick={() => setAnswers([...answers.slice(0, index), i])}>
              <span className="quiz-mark" aria-hidden="true">{isCorrect ? '✓' : isWrong ? '✗' : ''}</span>
              <span className="quiz-label">{l10n(option)}</span>
              {isCorrect && <span className="quiz-tag">{t('quiz.tagCorrect')}</span>}
              {isWrong && <span className="quiz-tag">{t('quiz.tagYours')}</span>}
            </button>
          );
        })}
      </fieldset>
      {/* Status region stays mounted so screen readers announce the feedback. */}
      <div role="status">{answered && (
        <div className="quiz-explain">
          <p className="quiz-verdict">{t(right ? 'quiz.correct' : 'quiz.wrong')}</p>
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
