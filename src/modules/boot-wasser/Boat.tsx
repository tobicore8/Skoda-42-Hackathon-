// Boat & water visual (from the original game, colours from DESIGN.md tokens). Inline SVG + CSS transitions, no image files.
// Water level = Team, tilt = (Result − Team), wave height = falling Standing.
import type { Strings } from "./strings";
import type { Metrics } from "./types";

const W = 320;
const H = 200;
const WAVELENGTH = 80;

/** y of the water surface: high trust = high water. */
export function surfaceY(trust: number): number {
  return 182 - trust * 13; // trust 10 -> 52, trust 0 -> 182 (on the rocks)
}

/** Tilt in degrees from the imbalance between result and trust. */
export function tiltDeg(result: number, trust: number): number {
  return Math.max(-20, Math.min(20, (result - trust) * 4));
}

/** Wave amplitude in px: grows as respect drops. */
export function waveAmp(respect: number): number {
  return 1.5 + (10 - respect) * 1.8;
}

function wavePath(amp: number, phase: number): string {
  const pts: string[] = [];
  for (let x = -WAVELENGTH * 2; x <= W + WAVELENGTH * 2; x += 8) {
    const y = amp * Math.sin(((x + phase) / WAVELENGTH) * 2 * Math.PI);
    pts.push(`${x === -WAVELENGTH * 2 ? "M" : "L"}${x},${y.toFixed(2)}`);
  }
  return `${pts.join(" ")} L${W + WAVELENGTH * 2},${H + 40} L${-WAVELENGTH * 2},${H + 40} Z`;
}

export function Boat({ metrics, capsized, t }: { metrics: Metrics; capsized: boolean; t: Strings }) {
  const y = surfaceY(metrics.team);
  const amp = waveAmp(metrics.standing);
  const tilt = tiltDeg(metrics.result, metrics.team);
  const bobSeconds = 1.6 + metrics.standing * 0.25; // calmer with high standing

  return (
    <figure className="bw-figure">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t.boatLabel(metrics.team, metrics.standing, metrics.result, capsized)}
        className="bw-svg"
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--color-surface)" />
            <stop offset="1" stopColor="var(--color-bg)" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sky)" />

        {/* Rocks on the bottom: visible when the water is low */}
        <path
          d={`M0,${H} L0,184 L30,176 L58,186 L92,172 L128,182 L160,170 L196,184 L232,174 L270,186 L300,178 L${W},184 L${W},${H} Z`}
          fill="var(--color-muted)"
        />

        {/* Back wave */}
        <g className="bw-water" style={{ transform: `translateY(${y + 4}px)` }}>
          <path className="bw-wave bw-wave-slow" d={wavePath(amp * 0.7, 30)} fill="var(--color-emerald)" opacity="0.35" />
        </g>

        {/* Boat */}
        <g
          className="bw-boat"
          style={{
            transform: capsized ? `translate(0px, ${y - 58}px)` : `translate(0px, ${y - 30}px)`,
            opacity: capsized ? 0.85 : 1,
          }}
        >
          <g className={capsized ? "" : "bw-bob"} style={{ animationDuration: `${bobSeconds}s` }}>
            <g
              className="bw-tilt"
              style={{ transform: `rotate(${capsized ? 165 : tilt}deg)` }}
            >
              {/* mast and sail */}
              <line x1="160" y1="-34" x2="160" y2="22" stroke="var(--color-emerald)" strokeWidth="3" />
              <path d="M163,-32 L198,16 L163,16 Z" fill="var(--color-surface)" stroke="var(--color-line)" />
              <path d="M157,-26 L132,16 L157,16 Z" fill="var(--color-electric)" opacity="0.9" />
              {/* hull */}
              <path d="M112,22 L208,22 L192,44 L128,44 Z" fill="var(--color-emerald)" stroke="var(--color-emerald)" strokeWidth="2" />
            </g>
          </g>
        </g>

        {/* Front wave */}
        <g className="bw-water" style={{ transform: `translateY(${y + 10}px)` }}>
          <path className="bw-wave" d={wavePath(amp, 0)} fill="var(--color-emerald)" opacity="0.8" />
        </g>
      </svg>
      <style>{`
        .bw-water, .bw-boat { transition: transform 900ms ease-in-out, opacity 900ms; }
        .bw-tilt { transform-box: fill-box; transform-origin: 50% 100%; transition: transform 900ms ease-in-out; }
        .bw-wave { animation: bw-drift 4s linear infinite; }
        .bw-wave-slow { animation-duration: 6s; animation-direction: reverse; }
        .bw-bob { animation: bw-bob 2s ease-in-out infinite; }
        @keyframes bw-drift { from { transform: translateX(0); } to { transform: translateX(-${WAVELENGTH}px); } }
        @keyframes bw-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(3px); } }
        @media (prefers-reduced-motion: reduce) {
          .bw-wave, .bw-bob { animation: none !important; }
          .bw-water, .bw-boat, .bw-tilt { transition: none !important; }
        }
      `}</style>
    </figure>
  );
}
