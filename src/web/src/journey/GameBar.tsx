// Sticky game bar on the leader's home and path: streak, rank and XP, today's goal, and the assistant one tap away.
import { rankFor, todayMinutesAt } from '../../../engine/rules';
import type { Progress } from '../../../shared/types';
import { openAssistant } from '../assistant/AssistantChat';
import { useT } from '../i18n';
import { BoltGlyph, SparkGlyph } from './glyphs';

export function GameBar({ progress }: { progress: Progress }) {
  const { t, locale } = useT();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }); // whole minutes, XP and days
  const { rank, xpInRank, xpForNext } = rankFor(progress.xp);
  const minutes = todayMinutesAt(progress);
  const goal = progress.dailyGoalMinutes;
  const fraction = Math.min(1, minutes / goal);
  const rankShare = xpForNext ? Math.min(1, xpInRank / xpForNext) : 1;

  return (
    <div className="game-bar" role="region" aria-label={t('stats.xp')}>
      <div className="game-bar-streak" title={t('stats.streak').replace('{streak}', number.format(progress.streakDays))}>
        <span className="game-bar-badge"><BoltGlyph size={18} /></span>
        <span className="game-bar-value">{number.format(progress.streakDays)}</span>
        <span className="sr-only">{t('stats.streak').replace('{streak}', number.format(progress.streakDays))}</span>
      </div>
      <div className="game-bar-rank">
        <span className="game-bar-label">{t('stats.rank').replace('{rank}', String(rank))} · {number.format(progress.xp)} XP</span>
        <div className="game-bar-track" role="progressbar" aria-label={t('stats.xp')}
          aria-valuemin={0} aria-valuemax={xpForNext ?? xpInRank} aria-valuenow={xpInRank}>
          <div className="game-bar-fill" style={{ transform: `scaleX(${rankShare})` }} />
        </div>
      </div>
      <div
        className="game-bar-ring"
        role="progressbar"
        aria-label={t('sprint.goal')}
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(minutes, goal)}
        style={{ backgroundImage: `conic-gradient(var(--electric) ${fraction}turn, var(--on-dark-track) ${fraction}turn)` }}
      >
        <span aria-hidden="true">{number.format(Math.min(minutes, goal))}/{number.format(goal)}</span>
      </div>
      <button type="button" className="button game-bar-ai" onClick={openAssistant}>
        <SparkGlyph size={18} />
        <span className="game-bar-ai-label">{t('assistant.open')}</span>
      </button>
    </div>
  );
}
