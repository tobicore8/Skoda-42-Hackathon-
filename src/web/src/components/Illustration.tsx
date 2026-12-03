import { useState } from 'react';

export type IllustrationName = 'login-hero' | 'empty-journeys' | 'empty-answer' | 'duck' | 'level-intro' | 'level-passed';

export const illustrationSrc = (name: IllustrationName) => `/illustrations/${name}.svg`;

interface Props {
  name: IllustrationName;
  className?: string;
}

/** Decorative flat illustration. Hides cleanly if the asset is missing so layouts never break. */
export function Illustration({ name, className = 'illustration' }: Props) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    <img
      src={illustrationSrc(name)}
      alt=""
      className={className}
      decoding="async"
      onError={() => setMissing(true)}
    />
  );
}
