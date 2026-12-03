// Quiz mission (#11): one question at a time, feedback and explanation right after the answer.
import { useEffect, useRef, useState } from 'react';
import { postEvent } from '../../api';
import { AssistantChat } from '../../assistant/AssistantChat';
import { useT } from '../../i18n';
import type { RendererProps } from '../pick';
import { askedEvent } from './quizHelp';
import { quizScore } from './quizScore';

export function QuizRenderer({ mission, onComplete }: RendererProps<'quiz'>) {
  const { t, l10n } = useT();
  const { questions } = mission.config;
  const firstOption = useRef<HTMLButtonElement>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [helpFor, setHelpFor] = useState<number>(); // question index with the assistant open
  const logged = useRef(new Set<number>());
  const question = questions[index];
  const picked = answers[index];
  const answered = picked !== undefined;
  const right = picked === question?.correct;
  const last = index === questions.length - 1;
  // After 'Next question' the focused button unmounts; move focus to the new question's first answer.
  useEffect(() => { if (index > 0) firstOption.current?.focus(); }, [index]);
  if (!question) {
    return (
      <div className="notice">
        <p>{t('quiz.empty')}</p>
        <button type="button" className="button" onClick={() => onComplete({})}>{t('runner.markDone')}</button>
      </div>
    );
  }
  const helpOpen = helpFor === index;
  // One event per question, once the assistant has replied. A lost event must not disturb the quiz.
  const logAsked = () => {
    if (logged.current.has(index)) return;
    logged.current.add(index);
    postEvent(askedEvent(mission.id, index)).catch(() => {});
  };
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
      {/* Optional help (#42): offered before answering; stays open afterwards so the source can be read. */}
      {(!answered || helpOpen) && (
        <div className="quiz-help">
          <button type="button" className="button secondary small" aria-expanded={helpOpen}
            onClick={() => setHelpFor(helpOpen ? undefined : index)}>
            {t(helpOpen ? 'assistant.close' : 'quiz.help')}
          </button>
          {helpOpen && (
            <div className="expand-in">
              <p className="muted small">{t('quiz.helpHint')}</p>
              <AssistantChat key={index} starterPrompts={[question.q]} context={l10n(question.q)} onAnswered={logAsked} />
            </div>
          )}
        </div>
      )}
      {/* Status region stays mounted so screen readers announce the feedback. */}
      <div role="status">{answered && (
        <div className="quiz-explain expand-in">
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
