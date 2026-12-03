// Shown instead of the daily sprint once every level is passed (#140): the journey's finishing moment.
import { useEffect, useRef } from 'react';
import type { Journey, Progress } from '../../../shared/types';
import { Illustration } from '../components/Illustration';
import { useT } from '../i18n';
import { badgeLabel } from './badges';

export function JourneyComplete({ journey, progress }: { journey: Journey; progress: Progress }) {
  const { t, l10n, locale } = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  const number = new Intl.NumberFormat(locale);
  useEffect(() => { heading.current?.focus(); }, []);

  return (
    <section className="journey-complete" aria-labelledby="journey-complete-title">
      <Illustration name="level-passed" className="illustration illustration-level" />
      <div className="journey-complete-body">
        <p className="journey-complete-label">{t('complete.label')}</p>
        <h2 id="journey-complete-title" ref={heading} tabIndex={-1}>{l10n(journey.title)}</h2>
        <p>{t('complete.text')}</p>
        <div className="score-blocks">
          <div className="score-block">
            <span className="score-value">{number.format(progress.xp)}</span>
            <span className="score-label">{t('complete.xp')}</span>
          </div>
          <div className="score-block">
            <span className="score-value">{number.format(journey.levels.length)}</span>
            <span className="score-label">{t('complete.levels')}</span>
          </div>
        </div>
        {progress.badges.length > 0 && (
          <>
            <h3>{t('complete.badges')}</h3>
            <ul className="badges">{progress.badges.map((b) => <li key={b}>{badgeLabel(b, t)}</li>)}</ul>
          </>
        )}
        <p className="journey-complete-note">{t('complete.review')}</p>
      </div>
    </section>
  );
}
