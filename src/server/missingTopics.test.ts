import { describe, expect, it } from 'vitest';
import type { AppEvent } from '../shared/types';
import { missingTopics, normalizeTopic } from './missingTopics';

describe('normalizeTopic', () => {
  it('lowercases, trims and drops punctuation and stop words', () => {
    expect(normalizeTopic('  How do I approve OVERTIME?  ')).toBe('approve overtime');
    expect(normalizeTopic('Who approves overtime for my team?')).toBe('approves overtime team');
  });

  it('drops Czech stop words and keeps diacritics', () => {
    expect(normalizeTopic('Jak mám schválit přesčasy?')).toBe('schválit přesčasy');
  });

  it('cuts to 60 characters without a trailing space', () => {
    const topic = normalizeTopic('shift '.repeat(20));
    expect(topic.length).toBeLessThanOrEqual(60);
    expect(topic).toBe(topic.trim());
  });

  it('returns an empty string when only stop words are left', () => {
    expect(normalizeTopic('What is it?')).toBe('');
  });
});

const ask = (userId: string, topic: string, at: string): AppEvent => ({ type: 'assistant_no_answer', userId, at, payload: { topic } });

describe('missingTopics', () => {
  const events: AppEvent[] = [
    ask('u1', 'shift handover', '2026-12-01T10:00:00Z'),
    ask('u2', 'shift handover', '2026-12-02T10:00:00Z'),
    ask('u1', 'shift handover', '2026-12-03T10:00:00Z'),
    ask('u3', 'overtime approval', '2026-12-01T09:00:00Z'),
    ask('u4', 'overtime approval', '2026-12-01T11:00:00Z'),
    ask('u5', 'parking', '2026-12-02T09:00:00Z'),
    { type: 'login', userId: 'u6', at: '2026-12-02T09:00:00Z' },
  ];

  it('groups by topic with count and last asked, most asked first', () => {
    expect(missingTopics(events)).toEqual([
      { topic: 'shift handover', count: 3, lastAsked: '2026-12-03T10:00:00Z' },
      { topic: 'overtime approval', count: 2, lastAsked: '2026-12-01T11:00:00Z' },
    ]);
  });

  it('hides topics that fewer than 2 different people asked', () => {
    const onePerson = [ask('u1', 'parking', '2026-12-01T10:00:00Z'), ask('u1', 'parking', '2026-12-02T10:00:00Z')];
    expect(missingTopics(onePerson)).toEqual([]);
  });

  it('never returns user ids', () => {
    expect(JSON.stringify(missingTopics(events))).not.toMatch(/u\d/);
  });
});
