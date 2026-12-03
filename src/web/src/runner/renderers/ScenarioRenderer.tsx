// Scenario mission (#15): plays a part of the Boot & Wasser game (src/modules/boot-wasser, #6).
// The game and its scenario texts load only when a scenario mission opens.
import { lazy, Suspense } from 'react';
import { findPart } from '../../../../modules/boot-wasser/parts';
import { useT } from '../../i18n';
import type { RendererProps } from '../pick';

const ScenarioPlayer = lazy(() => import('../../../../modules/boot-wasser/ScenarioPlayer').then((m) => ({ default: m.ScenarioPlayer })));

export function ScenarioRenderer({ mission, onComplete, saving }: RendererProps<'scenario'>) {
  const { t, locale } = useT();
  const { packId, role, chapterId } = mission.config;
  if (!findPart(packId, role, chapterId)) {
    return (
      <div className="notice">
        <p>{t('scenario.unavailable')}</p>
        <button type="button" className="button" onClick={() => onComplete({})}>{t('runner.markDone')}</button>
      </div>
    );
  }
  return (
    <Suspense fallback={<p className="muted">{t('scenario.loading')}</p>}>
      <ScenarioPlayer key={locale} pack={packId} role={role} chapter={chapterId} locale={locale}
        disabled={saving} onFinish={(result) => onComplete({ score: result.score })} />
    </Suspense>
  );
}

