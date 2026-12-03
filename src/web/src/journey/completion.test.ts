import { describe, expect, it } from 'vitest';
import type { JourneyState, LevelState } from '../../../engine/unlock';
import { isJourneyComplete } from './completion';

const level = (status: LevelState['status']): LevelState => ({ id: status, status, missions: [], test: [], review: [] });
const state = (levels: LevelState[]): JourneyState => ({ levels, next: null });

describe('isJourneyComplete', () => {
  it('is true only when every level is passed', () => {
    expect(isJourneyComplete(state([level('passed'), level('passed')]))).toBe(true);
    expect(isJourneyComplete(state([level('passed'), level('test')]))).toBe(false);
    expect(isJourneyComplete(state([level('passed'), level('locked')]))).toBe(false);
  });

  it('is false for a journey without levels', () => {
    expect(isJourneyComplete(state([]))).toBe(false);
  });
});
