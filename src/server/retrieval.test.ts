import { describe, expect, it } from 'vitest';
import { buildIndex, formatExcerpt, meetsRetrievalThreshold, MIN_RETRIEVAL_SCORE, rankSentences, search, tokenize } from './retrieval';
import { knowledge } from './test-knowledge';

describe('tokenize', () => {
  it('lowercases, drops stop words and plural s, and folds Czech accents', () => {
    expect(tokenize('How do I plan the Vacations?')).toEqual(['plan', 'vacation']);
    expect(tokenize('Kdy plánujeme dovolenou?')).toContain('vacation');
  });

  it('drops filler words of questions in English and Czech', () => {
    expect(tokenize('Who helps me when I want to recruit somebody?')).toEqual(['recruit']);
    expect(tokenize('Recruitment')).toEqual(['recruit']);
    expect(tokenize('Když chci, musím mít někoho')).toEqual([]);
  });
});

describe('search', () => {
  const index = buildIndex(knowledge);

  it('ranks the chunk that matches the question first', () => {
    expect(search(index, 'When should I plan vacation?')[0].chunk.id).toBe('vacation/slide-2');
    expect(search(index, 'Who helps me open a new position?')[0].chunk.id).toBe('new-hire/slide-3');
  });

  it('finds English content for a Czech question', () => {
    expect(search(index, 'Jak naplánovat dovolenou pro tým?')[0].chunk.id).toBe('vacation/slide-2');
  });

  it('returns nothing for an unrelated question', () => {
    expect(search(index, 'What is the capital of France?')).toEqual([]);
  });

  it('returns at most k results, best first', () => {
    const hits = search(index, 'team conflict vacation position', 2);
    expect(hits).toHaveLength(2);
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[1].score);
  });

  it('works with an empty knowledge base', () => {
    expect(search(buildIndex({ ...knowledge, chunks: [] }), 'vacation')).toEqual([]);
  });
});

describe('rankSentences', () => {
  const index = buildIndex(knowledge);

  it('ranks single sentences across chunks, rare words counting more than common ones', () => {
    const [top] = rankSentences(index, 'Who is the partner for a new position?');
    expect(top.chunk.id).toBe('new-hire/slide-3');
    expect(top.sentence).toBe('Talk to your HR Business Partner before you open a position.');
  });

  it('prefers the shorter sentence when the same number of words match', () => {
    const [top] = rankSentences(index, 'team plan approve');
    expect(top.sentence).toBe('Approve the plan by March.');
  });

  it('counts extra search terms half as much as the words of the question', () => {
    expect(rankSentences(index, 'team january approve')[0].sentence).toBe('Plan the team vacation in January.');
    expect(rankSentences(index, 'approve', 'team january')[0].sentence).toBe('Approve the plan by March.');
  });

  it('skips headings, questions and fragments of fewer than five words', () => {
    const chunk = { ...knowledge.chunks[0], text: '', sentences: [
      'Capacity planning (Vacation)', 'When is the vacation planned and approved?', 'What happens with vacation planned late:',
      'See: Vacation – planning guide',
      'Vacation is planned in January by the manager.',
    ] };
    const [top] = rankSentences(buildIndex({ ...knowledge, chunks: [chunk] }), 'When is vacation planned?');
    expect(top.sentence).toBe('Vacation is planned in January by the manager.');
  });

  it('returns nothing when no sentence matches', () => {
    expect(rankSentences(index, 'capital of France')).toEqual([]);
  });
});

describe('meetsRetrievalThreshold and formatExcerpt (#133)', () => {
  const index = buildIndex(knowledge);

  it('accepts strong on-topic matches and rejects weak off-topic matches', () => {
    const vacation = rankSentences(index, 'When do we plan vacation?')[0];
    expect(meetsRetrievalThreshold(vacation)).toBe(true);

    const offTopic = rankSentences(index, 'My team member has a broken laptop')[0];
    expect(offTopic).toBeDefined();
    expect(meetsRetrievalThreshold(offTopic)).toBe(false);
  });

  it('accepts two distinct matches in a long question only when the score meets the floor', () => {
    const hit = { chunk: knowledge.chunks[0], sentence: '', score: MIN_RETRIEVAL_SCORE, matched: 2, queryTerms: 11 };
    expect(meetsRetrievalThreshold(hit)).toBe(true);
    expect(meetsRetrievalThreshold({ ...hit, score: MIN_RETRIEVAL_SCORE - 0.01 })).toBe(false);
    expect(meetsRetrievalThreshold({ ...hit, matched: 1 })).toBe(false);
    expect(meetsRetrievalThreshold({ ...hit, matched: 1, queryTerms: 1 })).toBe(true);
    expect(meetsRetrievalThreshold({ ...hit, matched: 0, queryTerms: 0 })).toBe(false);
  });

  it('adds missing spaces and caps long excerpts cleanly', () => {
    expect(formatExcerpt('HeadingText starts here.Next sentence:details.')).toBe('Heading Text starts here. Next sentence: details.');
    const long = formatExcerpt('word '.repeat(80), 40);
    expect(long.length).toBeLessThanOrEqual(40);
    expect(long.endsWith('…')).toBe(true);
  });
});
