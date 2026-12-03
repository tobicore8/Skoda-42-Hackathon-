// Scenario missions pick their player by config.packId. Packs with their own player (for example
// 'leadership-dilemma') use it; every other pack plays a part of the Boot & Wasser game (#6, #15).
// The Boot & Wasser game and its scenario texts load only when such a mission opens.
import { lazy, Suspense, type ComponentType } from 'react';
import { findPart } from '../../../../modules/boot-wasser/parts';
import { LoadingBar, Skeleton } from '../../components/Motion';
import { useT } from '../../i18n';
import { LeadershipDilemma } from '../dilemma/LeadershipDilemma';
import { DreamTeam } from '../dream-team/DreamTeam';
import { FeedbackCoach } from '../feedback-coach/FeedbackCoach';
import { SpotTheHazard } from '../hazard/SpotTheHazard';
import type { RendererProps } from '../pick';

const ScenarioPlayer = lazy(() => import('../../../../modules/boot-wasser/ScenarioPlayer').then((m) => ({ default: m.ScenarioPlayer })));

const PACKS: Record<string, ComponentType<RendererProps<'scenario'>>> = {
  'leadership-dilemma': LeadershipDilemma,
  'safety-walk': SpotTheHazard,
  'feedback-coach': FeedbackCoach,
  'dream-team': DreamTeam,
};

export const hasScenarioPack = (packId: string) => Object.hasOwn(PACKS, packId);

export function ScenarioRenderer(props: RendererProps<'scenario'>) {
  const { mission, onComplete, saving } = props;
  const { t, locale } = useT();
  const { packId, role, chapterId } = mission.config;
  if (hasScenarioPack(packId)) {
    const Pack = PACKS[packId];
    return <Pack {...props} />;
  }
  if (!findPart(packId, role, chapterId)) {
    return (
      <div className="notice">
        <p>{t('scenario.unavailable')}</p>
        <button type="button" className="button" onClick={() => onComplete({})}>{t('runner.markDone')}</button>
      </div>
    );
  }
  return (
    <Suspense fallback={<><LoadingBar label={t('scenario.loading')} /><Skeleton lines={3} cards={2} /></>}>
      <ScenarioPlayer key={locale} pack={packId} role={role} chapter={chapterId} locale={locale}
        disabled={saving} onFinish={(result) => onComplete({ score: result.score })} />
    </Suspense>
  );
}
