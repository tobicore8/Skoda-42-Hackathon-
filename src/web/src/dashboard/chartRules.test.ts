import { describe, expect, it } from 'vitest';
import { clampShare, donutDash, linePoints, niceMax, pathOf, staggerIndex } from './chartRules';

describe('management chart rules', () => {
  it('clamps shares and treats missing data as zero', () => {
    expect(clampShare(null)).toBe(0);
    expect(clampShare(-0.2)).toBe(0);
    expect(clampShare(1.4)).toBe(1);
    expect(clampShare(0.42)).toBe(0.42);
  });

  it('rounds the axis maximum up to a tidy value', () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(13)).toBe(15);
    expect(niceMax(42)).toBe(50);
    expect(niceMax(100)).toBe(100);
  });

  it('spreads points over the box, with the maximum at the top', () => {
    const box = { left: 10, top: 0, width: 100, height: 50 };
    expect(linePoints([0, 5, 10], box, 10)).toEqual([{ x: 10, y: 50 }, { x: 60, y: 25 }, { x: 110, y: 0 }]);
    expect(linePoints([4], box, 8)).toEqual([{ x: 60, y: 25 }]);
    expect(linePoints([], box, 1)).toEqual([]);
  });

  it('builds an SVG path', () => {
    expect(pathOf([{ x: 0, y: 1 }, { x: 2, y: 3 }])).toBe('M0 1 L2 3');
  });

  it('draws a donut arc proportional to the share', () => {
    const [arc, gap] = donutDash(0.25, 10).split(' ').map(Number);
    expect(arc).toBeCloseTo((2 * Math.PI * 10) / 4, 1);
    expect(arc + gap).toBeCloseTo(2 * Math.PI * 10, 1);
    expect(donutDash(null, 10).startsWith('0 ')).toBe(true);
  });

  it('caps the stagger so late cards are not slow', () => {
    expect(staggerIndex(0)).toBe(0);
    expect(staggerIndex(2)).toBe(2);
    expect(staggerIndex(9)).toBe(4);
  });
});
