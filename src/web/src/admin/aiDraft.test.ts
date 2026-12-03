import { describe, expect, it } from 'vitest';
import type { Mission } from '../../../shared/types';
import { defaultSentenceIndex } from './AiDraftPanel';
import { draftReviewKey } from './MissionForm';

const baseMission: Mission = {
  id: 'm1',
  type: 'article',
  topic: 'leadership',
  title: { en: 'Title', cs: 'Název' },
  summary: { en: 'Summary', cs: 'Shrnutí' },
  xp: 10,
  estMinutes: 2,
  status: 'draft',
  config: { body: { en: 'Body', cs: 'Text' } },
};

describe('defaultSentenceIndex (#136)', () => {
  it('skips heading fragments and questions to pick the first full sentence', () => {
    expect(defaultSentenceIndex([
      'Capacity planning (Vacation)',
      'When should we plan?',
      'Team leaders plan vacation with their team in January.',
    ])).toBe(2);
  });

  it('falls back to a longer statement or index 0 when no sentence ends with a full stop', () => {
    expect(defaultSentenceIndex(['Short heading', 'Plan team vacation well ahead of summer'])).toBe(1);
    expect(defaultSentenceIndex(['Short heading'])).toBe(0);
  });
});

describe('draftReviewKey (#136)', () => {
  it('uses distinct consistent banners for AI drafts, mock drafts without AI, and team drafts', () => {
    expect(draftReviewKey({ ...baseMission, origin: 'team' })).toBe('admin.draftNote');
    expect(draftReviewKey({ ...baseMission, origin: 'ai' })).toBe('admin.aiReview');
    expect(draftReviewKey({
      ...baseMission,
      origin: 'ai',
      summary: { en: 'Draft built without AI. Rewrite before publishing.', cs: 'Koncept vytvořený bez AI. Před zveřejněním přepište.' },
    })).toBe('admin.mockReview');
  });
});
