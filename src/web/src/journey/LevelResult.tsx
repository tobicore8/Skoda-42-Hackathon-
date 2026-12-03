// Shown right after a level test: passed, or failed with what happens next.
import type { LevelTestResult } from '../../../engine/levelTest';
import type { Level } from '../../../shared/types';
import { Illustration } from '../components/Illustration';
import { useT } from '../i18n';

export function LevelResult({ result, level, onContinue }: { result: LevelTestResult; level: Level; onContinue: () => void }) {
  const { t, l10n } = useT();
  const percent = (value: number) => `${Math.round(value * 100)} %`;
  const score = t('levelResult.score').replace('{score}', percent(result.score)).replace('{needed}', percent(level.finalTest.passScore));
  return (
    <section className="level-result" role="status">
      {result.passed && <Illustration name="level-passed" className="illustration illustration-level" />}
      <h2>{t(result.passed ? 'levelResult.passed' : 'levelResult.failed').replace('{level}', l10n(level.title))}</h2>
      <p>{score}</p>
      {!result.passed && <p>{t(level.finalTest.onFail === 'review' ? 'levelResult.review' : 'levelResult.retry')}</p>}
      <button type="button" className="button" onClick={onContinue}>{t('levelResult.continue')}</button>
    </section>
  );
}
