import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import type { RendererProps } from '../pick';
import { STEPS } from './content';
import { evaluateFeedback } from './rules';
import './feedbackCoach.css';

export function FeedbackCoach({ onComplete, saving }: RendererProps<'scenario'>) {
  const { t, l10n, locale } = useT();
  const [stepIndex, setStepIndex] = useState(0);
  const [choices, setChoices] = useState<number[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  const step = STEPS[stepIndex];
  const choiceIndex = choices[stepIndex];
  const answered = choiceIndex !== undefined;
  const chosen = answered ? step.choices[choiceIndex] : undefined;
  const finalStep = stepIndex === STEPS.length - 1;
  const { clarity, trust, score } = evaluateFeedback(choices.map((choice, index) => STEPS[index].choices[choice]));
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  const stepLabel = t('feedbackCoach.step')
    .replace('{step}', String(stepIndex + 1))
    .replace('{total}', String(STEPS.length));

  useEffect(() => {
    if (stepIndex > 0 || answered) heading.current?.focus();
  }, [stepIndex, answered]);

  return (
    <div className="feedback-coach">
      <section className="feedback-coach-brief" aria-label={t('feedbackCoach.situation')}>
        <p>{t('feedbackCoach.intro')}</p>
        <div className="feedback-coach-meters">
          {([
            [t('feedbackCoach.clarity'), clarity],
            [t('feedbackCoach.trust'), trust],
          ] as const).map(([label, value]) => (
            <div className="feedback-coach-meter" key={label}>
              <span>{label} <strong>{percent.format(value)}</strong></span>
              <span
                className="feedback-coach-track"
                role="meter"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(value * 100)}
              >
                <span style={{ width: `${value * 100}%` }} />
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="feedback-coach-step">
        <p className="type-tag">{stepLabel}</p>
        <h3 ref={heading} tabIndex={-1}>{chosen ? t('feedbackCoach.reply') : l10n(step.title)}</h3>
        {chosen ? (
          <>
            <p className="feedback-coach-selected">{l10n(chosen.phrase)}</p>
            <p className="feedback-coach-reply">{l10n(chosen.reply)}</p>
            {finalStep && (
              <div className="feedback-coach-summary">
                <strong>{t('feedbackCoach.score').replace('{score}', percent.format(score))}</strong>
                <p>{t('feedbackCoach.takeaway')}</p>
              </div>
            )}
            <button type="button" className="button" disabled={saving} onClick={() => {
              if (finalStep) onComplete({ score });
              else setStepIndex(stepIndex + 1);
            }}>
              {t(finalStep ? 'feedbackCoach.finish' : 'feedbackCoach.next')}
            </button>
          </>
        ) : (
          <>
            <p>{l10n(step.prompt)}</p>
            <ul className="feedback-coach-choices">
              {step.choices.map(({ phrase }, index) => (
                <li key={index}>
                  <button type="button" className="button secondary" onClick={() => setChoices([...choices, index])}>
                    {l10n(phrase)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
