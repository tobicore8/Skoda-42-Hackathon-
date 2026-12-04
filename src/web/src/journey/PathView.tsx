// Duolingo-style path: a vertical trail of round nodes per level, stats in a side panel on wide screens.
import { rankFor } from '../../../engine/rules';
import type { JourneyState, MissionStatus } from '../../../engine/unlock';
import type { Journey, Mission, Progress } from '../../../shared/types';
import { Illustration } from '../components/Illustration';
import { badgeLabel } from './badges';
import { BoltGlyph, LockGlyph, PlayGlyph } from './glyphs';
import { useT } from '../i18n';

interface Props {
  journey: Journey;
  state: JourneyState;
  progress: Progress;
  onOpen: (mission: Mission) => void;
  onBack: () => void;
}

export function PathView({ journey, state, progress, onOpen, onBack }: Props) {
  const { t, l10n } = useT();
  const byId = new Map(journey.missions.map((m) => [m.id, m]));
  const { rank, xpInRank, xpForNext } = rankFor(progress.xp);


  const node = (id: string, status: MissionStatus, kind: 'lesson' | 'test', position: number, review = false) => {
    const mission = byId.get(id)!;
    const current = state.next === id;
    const disabled = status === 'locked';
    const label = `${l10n(mission.title)}: ${t(disabled ? 'status.locked' : status === 'done' ? 'status.done' : 'path.start')}`;
    return (
      <li key={id} className={`node-row pos-${position % 4}${status === 'done' ? ' is-done' : ''}`}>
        <button
          type="button"
          className={`node ${kind} ${status}${current ? ' current' : ''}`}
          disabled={disabled}
          aria-label={label}
          aria-current={current ? 'step' : undefined}
          onClick={() => onOpen(mission)}
        >
          <span aria-hidden="true">{status === 'done' ? '✓' : disabled ? <LockGlyph /> : kind === 'test' ? '★' : current ? <PlayGlyph size={26} /> : mission.xp}</span>
        </button>
        <span className="node-title">{l10n(mission.title)}{current && <span className="node-xp"> · +{mission.xp} XP</span>}{review && <span className="review-tag"> · {t('path.review')}</span>}</span>
      </li>
    );
  };

  return (
    <section className="path-layout">
      <aside className="path-side">
        <button type="button" className="button secondary small" onClick={onBack}>{t('runner.close')}</button>
        <h2>{l10n(journey.title)}</h2>
        <div className="score-blocks">
          <div className="score-block">
            <span className="score-value" aria-hidden="true">{rank}</span>
            <span className="score-label">{t('stats.rank').replace('{rank}', String(rank))}</span>
          </div>
          <div className="score-block">
            <span className="score-value streak-value" aria-hidden="true"><span className="streak-badge"><BoltGlyph size={18} /></span>{progress.streakDays}</span>
            <span className="score-label">{t('stats.streak').replace('{streak}', String(progress.streakDays))}</span>
          </div>
        </div>
        <div
          className="xp-bar"
          role="progressbar"
          aria-label={t('stats.xp')}
          aria-valuemin={0}
          aria-valuemax={xpForNext ?? xpInRank}
          aria-valuenow={xpInRank}
        >
          <div className="xp-fill" style={{ transform: `scaleX(${xpForNext ? Math.min(1, xpInRank / xpForNext) : 1})` }} />
        </div>
        <p className="muted">
          {xpForNext
            ? t('stats.xpToNext').replace('{xp}', String(progress.xp)).replace('{left}', String(xpForNext - xpInRank))
            : t('stats.xpMax').replace('{xp}', String(progress.xp))}
        </p>
        {progress.badges.length > 0 && (
          <ul className="badges" aria-label={t('stats.badges')}>
            {progress.badges.map((b) => <li key={b}>{badgeLabel(b, t)}</li>)}
          </ul>
        )}
      </aside>
      <div className="path">
        {journey.levels.map((level, i) => {
          const ls = state.levels[i];
          return (
            <div key={level.id} className={`level-block ${ls.status}`}>
              <h3>{l10n(level.title)} <span className="muted">· {t(`level.${ls.status}`)}</span></h3>
              {ls.review.length > 0 && <p className="notice">{t('path.reviewNotice')}</p>}
              {/* Level intro: only at the start of an open level, before its first lesson is done. */}
              {ls.status === 'open' && ls.missions.every((m) => m.status !== 'done') && (
                <Illustration name="level-intro" className="illustration illustration-level" />
              )}
              <ol className="trail">
                {ls.missions.map((m, j) => node(m.id, m.status, 'lesson', j, ls.review.includes(m.id)))}
                {ls.test.map((m, j) => node(m.id, m.status, 'test', ls.missions.length + j))}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}
