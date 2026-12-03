// Scenario missions pick their player by config.packId. Packs without a player yet
// (Boot & Wasser, #15) keep the 'Mark as done' fallback so the path can still be tried.
import type { ComponentType } from 'react';
import { useT } from '../../i18n';
import { LeadershipDilemma } from '../dilemma/LeadershipDilemma';
import type { RendererProps } from '../pick';

const PACKS: Record<string, ComponentType<RendererProps<'scenario'>>> = {
  'leadership-dilemma': LeadershipDilemma,
};

export const hasScenarioPack = (packId: string) => Object.hasOwn(PACKS, packId);

export function ScenarioRenderer(props: RendererProps<'scenario'>) {
  const { t } = useT();
  const Pack = hasScenarioPack(props.mission.config.packId) ? PACKS[props.mission.config.packId] : undefined;
  if (Pack) return <Pack {...props} />;
  return (
    <div className="notice">
      <p>{t('runner.missing')}</p>
      <button type="button" className="button" disabled={props.saving} onClick={() => props.onComplete({})}>{t('runner.markDone')}</button>
    </div>
  );
}
