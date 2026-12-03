// Decorative flat illustration from public/illustrations (DESIGN.md 7.1). Renders nothing if the file fails to load.
import { useState } from 'react';
import './illustration.css';

export type IllustrationName =
  | 'login-hero' | 'level-intro' | 'level-passed' | 'empty-journeys' | 'empty-answer' | 'duck';

export function Illustration({ name, height }: { name: IllustrationName; height: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img className="illustration" src={`/illustrations/${name}.svg`} alt="" height={height}
      onError={() => setFailed(true)} />
  );
}
