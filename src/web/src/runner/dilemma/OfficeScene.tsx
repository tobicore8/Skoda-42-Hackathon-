// The isometric office the dilemma plays in. Plain SVG shapes, no images, so it scales and stays light.
// Spot positions are exported so the speech bubbles (HTML buttons) can sit above the right person.
import type { Spot } from './rules';

const W = 400;
const H = 300;

/** Grid point (x, y on the floor, z up) to SVG coordinates. The floor is 10 x 10 units. */
function p(x: number, y: number, z = 0): [number, number] {
  return [200 + (x - y) * 17.32, 90 + (x + y) * 10 - z * 20];
}
const pts = (...list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** Where each bubble points, in percent of the scene box. */
export const SPOT_POSITION: Record<Spot, { left: string; top: string }> = (() => {
  const at = (x: number, y: number, z: number) => {
    const [sx, sy] = p(x, y, z);
    return { left: `${(sx / W) * 100}%`, top: `${(sy / H) * 100}%` };
  };
  return { desk: at(2.1, 4.2, 2.2), phone: at(8, 6.8, 1.9), office: at(7.9, 0.6, 2.9) };
})();

interface BoxProps { x: number; y: number; w: number; d: number; h: number; top: string; left: string; right: string; z?: number }
function Box({ x, y, w, d, h, top, left, right, z = 0 }: BoxProps) {
  return (
    <g>
      <polygon points={pts(p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h))} fill={left} />
      <polygon points={pts(p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x + w, y, z + h))} fill={right} />
      <polygon points={pts(p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h))} fill={top} />
    </g>
  );
}

/** A seated person whose lower body the desk in front will hide. */
function Person({ x, y, shirt, hair, highlight }: { x: number; y: number; shirt: string; hair: string; highlight?: boolean }) {
  const [sx, sy] = p(x, y, 0.55);
  return (
    <g>
      {highlight && <ellipse cx={sx} cy={sy - 14} rx={15} ry={20} fill="var(--color-electric)" opacity={0.35} />}
      <rect x={sx - 8} y={sy - 20} width={16} height={22} rx={6} fill={shirt} />
      <circle cx={sx} cy={sy - 27} r={7} fill="#f2c9a0" />
      <path d={`M${sx - 7} ${sy - 28} a7 7 0 0 1 14 0 q-7 -4 -14 0z`} fill={hair} />
    </g>
  );
}

function Desk({ x, y }: { x: number; y: number }) {
  const [mx, my] = p(x + 0.9, y + 0.35, 0.75);
  return (
    <g>
      <Box x={x} y={y} w={1.8} d={0.9} h={0.75} top="#ecdcbc" left="#cbb58f" right="#b59f79" />
      <rect x={mx - 9} y={my - 16} width={18} height={12} rx={2} fill="#2d3b36" />
      <rect x={mx - 1.5} y={my - 4} width={3} height={4} fill="#2d3b36" />
    </g>
  );
}

export function OfficeScene() {
  return (
    <svg className="dl-scene-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true" focusable="false">
      {/* walls and floor */}
      <polygon points={pts(p(0, 0), p(0, 10), p(0, 10, 3), p(0, 0, 3))} fill="#d5e6dc" />
      <polygon points={pts(p(0, 0), p(10, 0), p(10, 0, 3), p(0, 0, 3))} fill="#e3efe8" />
      <polygon points={pts(p(0, 0, 2.85), p(10, 0, 2.85), p(10, 0, 3), p(0, 0, 3))} fill="var(--color-electric)" />
      <polygon points={pts(p(0, 0, 2.85), p(0, 10, 2.85), p(0, 10, 3), p(0, 0, 3))} fill="var(--color-electric)" />
      <polygon points={pts(p(0, 0), p(10, 0), p(10, 10), p(0, 10))} fill="#f4f7f5" />
      <polygon points={pts(p(10, 0), p(10, 10), p(10, 10, -0.4), p(10, 0, -0.4))} fill="#a9bdb4" />
      <polygon points={pts(p(0, 10), p(10, 10), p(10, 10, -0.4), p(0, 10, -0.4))} fill="#c3d3cc" />
      {/* window and door */}
      <polygon points={pts(p(1, 0, 1), p(4.2, 0, 1), p(4.2, 0, 2.4), p(1, 0, 2.4))} fill="#bfe3f2" stroke="#fff" strokeWidth={2} />
      <polygon points={pts(p(0, 7.4, 0), p(0, 8.7, 0), p(0, 8.7, 2.1), p(0, 7.4, 2.1))} fill="#8a6b4e" />
      <circle cx={p(0, 8.45, 1)[0]} cy={p(0, 8.45, 1)[1]} r={1.8} fill="#e9c46a" />

      {/* glass office of the project lead, back corner */}
      <polygon points={pts(p(5.5, 0), p(10, 0), p(10, 3), p(5.5, 3))} fill="#e6f0ea" />
      <Person x={7.9} y={0.7} shirt="#5b6abf" hair="#6b4a2f" />
      <Desk x={7} y={1.1} />
      <polygon points={pts(p(5.5, 0), p(5.5, 3), p(5.5, 3, 2.3), p(5.5, 0, 2.3))} fill="rgb(120 250 174 / 0.18)" stroke="var(--color-emerald)" strokeWidth={1.2} />
      <polygon points={pts(p(5.5, 3), p(10, 3), p(10, 3, 2.3), p(5.5, 3, 2.3))} fill="rgb(120 250 174 / 0.18)" stroke="var(--color-emerald)" strokeWidth={1.2} />

      {/* team desks: Adam sits at the front left one */}
      <Person x={2.1} y={4.2} shirt="#e07a5f" hair="#2b2b2b" highlight />
      <Desk x={1.2} y={4.5} />
      <Person x={4.7} y={4.2} shirt="#3d8b6d" hair="#c8a165" />
      <Desk x={3.8} y={4.5} />
      <Person x={2.1} y={6.9} shirt="#8e6bbf" hair="#5a3825" />
      <Desk x={1.2} y={7.2} />
      <Desk x={3.8} y={7.2} />

      {/* phone table for the customer call */}
      <Box x={7.3} y={6.3} w={1.4} d={1.1} h={0.9} top="#ffffff" left="#c9d6d0" right="#b2c3bb" />
      <text x={p(8, 6.85, 0.9)[0]} y={p(8, 6.85, 0.9)[1] + 2} fontSize={16} textAnchor="middle">{'☎️'}</text>

      {/* plant, sofa, beanbag */}
      <Box x={0.4} y={9} w={0.7} d={0.7} h={0.6} top="#7a5a3c" left="#a87b52" right="#8f6744" />
      <circle cx={p(0.75, 9.35, 1.2)[0]} cy={p(0.75, 9.35, 1.2)[1]} r={11} fill="#3f8f5b" />
      <circle cx={p(0.75, 9.35, 1.7)[0] + 5} cy={p(0.75, 9.35, 1.7)[1]} r={8} fill="#52a86d" />
      <Box x={8.2} y={8.6} w={1.5} d={0.9} h={0.45} top="#cfe08a" left="#b5c86e" right="#9fb25c" />
      <Box x={8.2} y={9.2} w={1.5} d={0.3} h={0.9} top="#cfe08a" left="#b5c86e" right="#9fb25c" />
      <ellipse cx={p(9.3, 4.6)[0]} cy={p(9.3, 4.6)[1] - 6} rx={14} ry={10} fill="#a78bdb" />
    </svg>
  );
}
