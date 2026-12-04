import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JourneySchema } from '../shared/schemas';
import type { Mission } from '../shared/types';
import { MAX_SCREEN_CHARS, missionScreenText } from './screen';

const journey = JourneySchema.parse(JSON.parse(readFileSync('config/journeys/sample.json', 'utf8')));
const ofType = <T extends Mission['type']>(type: T) => journey.missions.find((m) => m.type === type) as Extract<Mission, { type: T }>;

describe('missionScreenText', () => {
  it('shows a quiz by its questions only, never the options or explanations', () => {
    const quiz = ofType('quiz');
    const text = missionScreenText(quiz, 'en');
    expect(text).toContain(quiz.title.en);
    for (const q of quiz.config.questions) {
      expect(text).toContain(q.q.en);
      expect(text).not.toContain(q.explain.en);
      for (const option of q.options) expect(text).not.toContain(option.en);
    }
  });

  it('never gives away a discovery hint or its accepted answers', () => {
    const discovery = ofType('discovery');
    const text = missionScreenText(discovery, 'en');
    expect(text).toContain(discovery.config.question.en);
    expect(text).not.toContain(discovery.config.hint.en);
    for (const word of discovery.config.accepted) expect(text.toLowerCase()).not.toContain(` ${word.toLowerCase()} `);
  });

  it('includes the article body in the chosen language', () => {
    const article = ofType('article');
    expect(missionScreenText(article, 'cs')).toContain(article.config.body.cs.slice(0, 40));
    expect(missionScreenText(article, 'cs')).toContain(article.title.cs);
  });

  it('caps very long text', () => {
    const article = ofType('article');
    const long = { ...article, config: { body: { en: 'word '.repeat(2000), cs: 'slovo '.repeat(2000) } } };
    expect(missionScreenText(long, 'en').length).toBeLessThanOrEqual(MAX_SCREEN_CHARS + 2);
  });
});
