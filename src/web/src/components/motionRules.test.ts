import { describe, expect, it } from 'vitest';
import { shakeClass, viewDirection } from './motionRules';

describe('viewDirection', () => {
  it('fades in the first view and a view at the same depth', () => {
    expect(viewDirection(null, 0)).toBe('fade');
    expect(viewDirection(1, 1)).toBe('fade');
  });

  it('slides forward into deeper views and back out of them', () => {
    expect(viewDirection(0, 2)).toBe('forward');
    expect(viewDirection(2, 1)).toBe('back');
  });
});

describe('shakeClass', () => {
  it('is empty before the first error and alternates afterwards so the animation replays', () => {
    expect(shakeClass(0)).toBe('');
    expect(shakeClass(1)).toBe('shake-a');
    expect(shakeClass(2)).toBe('shake-b');
    expect(shakeClass(3)).toBe('shake-a');
  });
});
