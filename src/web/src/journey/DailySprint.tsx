import { useId } from 'react';
import { todayMinutesAt } from '../../../engine/rules';
import type { Mission, Progress } from '../../../shared/types';
import { useT } from '../i18n';
import type { SprintSession } from './sprint';
import './dailySprint.css';

interface Props {
  tasks: readonly Mission[];
  progress: Progress;
  session: SprintSession | null;
  onContinue: () => void;
}

export function DailySprint({ tasks, progress, session, onContinue }: Props) {
  const { t, l10n, locale } = useT();
  const id = useId();
  const minutes = todayMinutesAt(progress);
  const goal = progress.dailyGoalMinutes;
  const fraction = Math.min(1, minutes / goal);
  const estimated = tasks.reduce((sum, task) => sum + task.estMinutes, 0);
  const number = new Intl.NumberFormat(locale);
  const goalProgress = t('sprint.goalProgress')
    .replace('{minutes}', number.format(minutes))
    .replace('{goal}', number.format(goal));

  return (
    <section className="daily-sprint" aria-labelledby={id}>
      <div className="sprint-overview">
        <h2 id={id}>{t('sprint.title')}</h2>
        <div
          className="sprint-ring"
          role="progressbar"
          aria-label={t('sprint.goal')}
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={Math.min(minutes, goal)}
          aria-valuetext={goalProgress}
          style={{ backgroundImage: `conic-gradient(var(--color-emerald) ${fraction}turn, var(--color-line) ${fraction}turn)` }}
        >
          <span aria-hidden="true">{goalProgress}</span>
        </div>
        <p>{t('stats.streak').replace('{streak}', number.format(progress.streakDays))}</p>
      </div>
      <div className="sprint-plan">
        {session && session.pending.length === 0 && (
          <p className="sprint-complete" role="status">
            <span aria-hidden="true">✦ </span>
            {t('sprint.complete').replace('{xp}', number.format(session.xp))}
          </p>
        )}
        {tasks.length > 0 ? (
          <>
            <p>{t('sprint.estimate').replace('{minutes}', number.format(estimated))}</p>
            <ol>
              {tasks.map((task) => <li key={task.id}>{l10n(task.title)}</li>)}
            </ol>
            <button type="button" className="button" onClick={onContinue}>
              {session?.pending.length ? t('sprint.continue') : t('sprint.start')}
            </button>
          </>
        ) : <p>{t('sprint.empty')}</p>}
      </div>
    </section>
  );
}
