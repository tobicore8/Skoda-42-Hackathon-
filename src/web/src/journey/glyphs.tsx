import type { ReactNode } from 'react';

// Small line glyphs in currentColor, so they take the DESIGN.md colour of their parent instead of emoji colours.
type Props = { size?: number };

const svg = (size: number, path: ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{path}</svg>
);

export const LockGlyph = ({ size = 22 }: Props) =>
  svg(size, <><rect x="5" y="11" width="14" height="10" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>);

export const BoltGlyph = ({ size = 22 }: Props) =>
  svg(size, <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" stroke="none" />);

export const PlayGlyph = ({ size = 22 }: Props) =>
  svg(size, <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />);

export const SparkGlyph = ({ size = 20 }: Props) =>
  svg(size, <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />);
