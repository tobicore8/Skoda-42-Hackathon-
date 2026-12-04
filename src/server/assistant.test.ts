import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { JourneySchema } from '../shared/schemas';
import { answerQuestion, RateLimiter } from './assistant';
import type { LlmConfig } from './llm';
import { buildIndex } from './retrieval';
import { knowledge, seededQuestionKnowledge } from './test-knowledge';

const index = buildIndex(knowledge);
const SYSTEM = 'Answer in {{language}}. Reply NO_ANSWER if the sentence does not answer.';

type Body = { input: string; system_instruction: string; response_format?: unknown };
function fakeLlm(replies: string[]): LlmConfig & { bodies: Body[] } {
  const bodies: Body[] = [];
  const fetch = (async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)));
    const text = replies.shift();
    if (text === undefined) return new Response('', { status: 503 });
    return new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] }), { status: 200 });
  }) as unknown as typeof globalThis.fetch;
  return { apiKey: 'k', models: ['m'], fetch, log: () => {}, bodies };
}
const noLlm: LlmConfig = { models: ['m'] };

const seededQuestions = readdirSync('config/journeys').filter((file) => file.endsWith('.json')).flatMap((file) => {
  const journey = JourneySchema.parse(JSON.parse(readFileSync(`config/journeys/${file}`, 'utf8')));
  return journey.missions.flatMap((mission) => {
    if (mission.type === 'assistant') return mission.config.starterPrompts.map(({ en }) => en);
    if (mission.type === 'quiz') return mission.config.questions.map(({ q }) => q.en);
    return [];
  });
});
const seededIndex = buildIndex(seededQuestionKnowledge);

describe('answerQuestion without a key', () => {
  it.each(seededQuestions)('answers the seeded question: %s', async (question) => {
    const answer = await answerQuestion({ question, locale: 'en' }, { index: seededIndex, llm: noLlm, system: SYSTEM });
    expect(answer.mode).toBe('retrieval');
    expect(answer.sources).toHaveLength(1);
  });

  it('answers with the best passage and its source', async () => {
    const a = await answerQuestion({ question: 'When do we plan vacation?', locale: 'en' }, { index, llm: noLlm, system: SYSTEM });
    expect(a.mode).toBe('retrieval');
    expect(a.answer).toContain('Plan the team vacation in January.');
    expect(a.sources).toEqual([{ id: 'vacation/slide-2', label: 'Label vacation/slide-2' }]);
  });

  it('says it has no answer when nothing matches', async () => {
    const a = await answerQuestion({ question: 'What is the capital of France?', locale: 'en' }, { index, llm: noLlm, system: SYSTEM });
    expect(a).toEqual({ mode: 'none', answer: null, sources: [], related: [] });
  });

  it('says it has no answer for an off-topic question that only shares a generic word', async () => {
    const a = await answerQuestion({ question: 'My team member has a broken laptop', locale: 'en' }, { index, llm: noLlm, system: SYSTEM });
    expect(a).toEqual({ mode: 'none', answer: null, sources: [], related: [] });
  });

  it('still rejects a broken-laptop question against the larger synthetic handbook', async () => {
    const answer = await answerQuestion(
      { question: 'My team member has a broken laptop', locale: 'en' },
      { index: seededIndex, llm: noLlm, system: SYSTEM },
    );
    expect(answer).toEqual({ mode: 'none', answer: null, sources: [], related: [] });
  });

  it('returns only a short cleaned excerpt in retrieval mode rather than the whole slide', async () => {
    const a = await answerQuestion({ question: 'When do we plan vacation?', locale: 'en' }, { index, llm: noLlm, system: SYSTEM });
    expect(a.mode).toBe('retrieval');
    expect(a.answer).toBe('Plan the team vacation in January.');
    expect(a.answer).not.toContain('Approve the plan by March.');
  });
});

describe('answerQuestion with Gemini', () => {
  const terms = (t: string) => JSON.stringify({ terms: t });
  const reply = (answer: string, used: number[]) => JSON.stringify({ answer, used });

  it('sends the question and the best passages, numbered, and labels the answer with the passages it used', async () => {
    const llm = fakeLlm([terms('plan approve'), reply('Approve it by March.', [1])]);
    const a = await answerQuestion({ question: 'By when must the plan be approved?', locale: 'en' }, { index, llm, system: SYSTEM });
    expect(a).toMatchObject({ mode: 'llm', answer: 'Approve it by March.', sources: [{ id: 'vacation/slide-2' }] });
    expect(a.fromScreen).toBeUndefined();
    expect(llm.bodies).toHaveLength(2);
    expect(llm.bodies[0].input).toBe('By when must the plan be approved?');
    // The whole passage goes along now (the one-sentence limit was lifted on 4 Dec), not only the best sentence.
    expect(llm.bodies[1].input).toContain('[1] Plan the team vacation in January. Every person takes one block of two weeks. Approve the plan by March.');
    expect(llm.bodies[1].input).toContain("Leader's question: By when must the plan be approved?");
    expect(llm.bodies[1].system_instruction).toBe('Answer in English. Reply NO_ANSWER if the sentence does not answer.');
    expect(llm.bodies[1].response_format).toBeDefined();
  });

  it('finds the right passage through English search terms when the question uses other words', async () => {
    const llm = fakeLlm([terms('open position HR business partner'), reply('Talk to your HR Business Partner first.', [1])]);
    const a = await answerQuestion({ question: 'Who helps me when I want to hire somebody?', locale: 'en' }, { index, llm, system: SYSTEM });
    expect(a.sources).toEqual([{ id: 'new-hire/slide-3', label: 'Label new-hire/slide-3' }]);
    expect(llm.bodies[0]).toMatchObject({ input: 'Who helps me when I want to hire somebody?' });
    expect(llm.bodies[1].input).toContain('[1] Talk to your HR Business Partner before you open a position.');
  });

  it('says it has no answer when the search terms cannot be made and the question finds nothing', async () => {
    const a = await answerQuestion({ question: 'Who helps me when I want to hire somebody?', locale: 'en' }, { index, llm: fakeLlm(['not json']), system: SYSTEM });
    expect(a.mode).toBe('none');
  });

  it('gets search terms for a Czech question, because the material is English, and answers in Czech', async () => {
    const llm = fakeLlm([terms('plan vacation approve'), reply('Schvalte ho do března.', [1])]);
    const a = await answerQuestion({ question: 'Dokdy musím schválit plán?', locale: 'cs' }, { index, llm, system: SYSTEM });
    expect(a).toMatchObject({ mode: 'llm', answer: 'Schvalte ho do března.', sources: [{ id: 'vacation/slide-2' }] });
    expect(llm.bodies[0].input).toBe('Dokdy musím schválit plán?');
    expect(llm.bodies[1].system_instruction).toContain('Czech');
  });

  it('turns NO_ANSWER into no answer, but keeps the found passages as related', async () => {
    const llm = fakeLlm([terms('vacation block'), reply('NO_ANSWER', [])]);
    const a = await answerQuestion({ question: 'How long is the vacation block?', locale: 'en' }, { index, llm, system: SYSTEM });
    expect(a.mode).toBe('none');
    expect(a.answer).toBeNull();
    expect(a.related[0].id).toBe('vacation/slide-2');
  });

  it('answers a question about the screen from the mission text, and says so', async () => {
    const screenText = 'Mission (article): Budget basics\nPlan versus actual: compare them every month.';
    const llm = fakeLlm([terms('mission about'), reply('It shows how to compare plan and actual spending each month.', [0])]);
    const a = await answerQuestion({ question: 'What is this about?', locale: 'en' }, { index, llm, system: SYSTEM, screenText });
    expect(a).toMatchObject({ mode: 'llm', sources: [], fromScreen: true });
    expect(llm.bodies[1].input).toContain(`On screen now (source 0):\n${screenText}`);
  });

  it('does not claim the screen when nothing is open', async () => {
    const llm = fakeLlm([terms('plan approve'), reply('Approve it by March.', [0, 1])]);
    const a = await answerQuestion({ question: 'By when must the plan be approved?', locale: 'en' }, { index, llm, system: SYSTEM });
    expect(a.fromScreen).toBeUndefined();
    expect(llm.bodies[1].input).toContain('Nothing is open on screen.');
  });

  it('falls back to the passage when Gemini is unavailable', async () => {
    const a = await answerQuestion({ question: 'When do we plan vacation?', locale: 'en' }, { index, llm: fakeLlm([]), system: SYSTEM });
    expect(a.mode).toBe('retrieval');
    expect(a.answer).toContain('Plan the team vacation in January.');
  });

  it('uses the same fallback for a long seeded prompt when Gemini returns 503', async () => {
    const question = 'How much vacation does someone get who joins in the middle of the year?';
    const answer = await answerQuestion({ question, locale: 'en' }, { index: seededIndex, llm: fakeLlm([]), system: SYSTEM });
    expect(answer).toMatchObject({ mode: 'retrieval', sources: [{ id: 'vacation/slide-1' }] });
  });

  it('adds quiz context to the search but not the answer options', async () => {
    const llm = fakeLlm([terms('open position'), reply('Talk to your HR Business Partner.', [1])]);
    const a = await answerQuestion({ question: 'Who do I ask?', context: 'Who helps you open a new position?', locale: 'en' }, { index, llm, system: SYSTEM });
    expect(a.sources[0].id).toBe('new-hire/slide-3');
    expect(llm.bodies[1].input).toContain('Quiz question on screen: Who helps you open a new position?');
  });
});


describe('RateLimiter', () => {
  it('allows max requests per window per user, then blocks until the window passes', () => {
    const limiter = new RateLimiter(2, 60_000);
    expect([limiter.allow('u', 0), limiter.allow('u', 1), limiter.allow('u', 2)]).toEqual([true, true, false]);
    expect(limiter.allow('other', 2)).toBe(true);
    expect(limiter.allow('u', 60_001)).toBe(true);
  });
});
