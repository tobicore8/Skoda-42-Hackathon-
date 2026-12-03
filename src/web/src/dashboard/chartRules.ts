// Pure helpers for the management dashboard charts. No React, so they can be unit tested.

/** Clamp a share to 0..1; null (no data) counts as 0 for drawing. */
export const clampShare = (v: number | null): number => (v === null || Number.isNaN(v) ? 0 : Math.min(1, Math.max(0, v)));

/** Rounded-up axis maximum with a tidy step: 7 -> 10, 13 -> 15, 42 -> 50. Never below 1. */
export function niceMax(value: number): number {
  if (value <= 1) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 1.5, 2, 2.5, 5, 10].find((s) => s * magnitude >= value) ?? 10;
  return step * magnitude;
}

export interface Point { x: number; y: number }

/** Points of a line chart inside a box (left, top, width, height); y grows downwards as in SVG. */
export function linePoints(values: number[], box: { left: number; top: number; width: number; height: number }, max: number): Point[] {
  if (values.length === 0) return [];
  const stepX = values.length === 1 ? 0 : box.width / (values.length - 1);
  return values.map((v, i) => ({
    x: Math.round((box.left + (values.length === 1 ? box.width / 2 : i * stepX)) * 10) / 10,
    y: Math.round((box.top + box.height - (Math.max(0, v) / max) * box.height) * 10) / 10,
  }));
}

export const pathOf = (points: Point[]): string => points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');

/** stroke-dasharray for a donut arc of `share` on a circle with radius r. */
export function donutDash(share: number | null, r: number): string {
  const circumference = 2 * Math.PI * r;
  const arc = clampShare(share) * circumference;
  return `${Math.round(arc * 100) / 100} ${Math.round((circumference - arc) * 100) / 100}`;
}

/** Entrance delay index for staggered cards, capped so the last card still starts quickly. */
export const staggerIndex = (i: number, cap = 4): number => Math.min(Math.max(0, i), cap);
