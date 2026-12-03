import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppEventSchema } from '../../../../shared/schemas';
import type { Mission } from '../../../../shared/types';
import { askBody } from '../../assistant/askBody';
import { I18nProvider } from '../../i18n';
import { askedEvent } from './quizHelp';
import { QuizRenderer } from './QuizRenderer';

type Quiz = Extract<Mission, { type: 'quiz' }>;
const text = (en: string) => ({ en, cs: en });
const render = (questions: Quiz['config']['questions']) => {
  const mission = { id: 'q1', type: 'quiz', config: { questions } } as Quiz;
  return renderToStaticMarkup(createElement(I18nProvider, null, createElement(QuizRenderer, { mission, onComplete: () => {} })));
};

describe('quiz help', () => {
  it('logs assistant_asked with the mission and question index only', () => {
    const event = askedEvent('q1', 2);
    expect(event).toEqual({ type: 'assistant_asked', missionId: 'q1', payload: { missionId: 'q1', questionIndex: 2 } });
    expect(AppEventSchema.safeParse({ ...event, userId: 'u', at: new Date().toISOString() }).success).toBe(true);
  });

  it('sends the quiz question as context, but not twice', () => {
    expect(askBody('Who helps me?', 'en', 'How much leave?')).toEqual({ question: 'Who helps me?', locale: 'en', context: 'How much leave?' });
    expect(askBody('How much leave?', 'en', 'How much leave?')).toEqual({ question: 'How much leave?', locale: 'en' });
  });

  it('cuts long text to the server limit of 500 characters', () => {
    const body = askBody('a'.repeat(600), 'cs', 'b'.repeat(600));
    expect(body.question).toHaveLength(500);
    expect(body.context).toHaveLength(500);
  });

  it('offers help before the answer', () => {
    const html = render([{ q: text('Q?'), options: [text('a'), text('b')], correct: 0, explain: text('why') }]);
    expect(html).toContain('Not sure? Ask the assistant');
  });

  it('shows an empty state for a quiz without questions', () => {
    expect(render([])).toContain('This quiz has no questions yet.');
  });
});
