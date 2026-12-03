import { describe, expect, it, vi } from 'vitest';
import type { KnowledgeChunk } from '../../pipelines/knowledge';
import { MissionSchema } from '../shared/schemas';
import { buildDraft, CS_REVIEW_MARK, CS_TRANSLATE_MARK } from './drafts';
import { MAX_EXCERPT_CHARS } from './llm';

// Synthetic chunk written for the test. Not organizer material.
const chunk: KnowledgeChunk = {
  id: 'vacation/slide-2', unit: 'vacation', kind: 'slide', label: 'Vacation, slide 2', title: 'Planning vacation',
  text: '', sentences: ['Plan the team vacation in January. Approve it by March.', `${'Long sentence '.repeat(40)}end.`],
};
const off = { models: ['m'] };

const geminiReply = (data: unknown) => ({
  ok: true, status: 200,
  json: async () => ({ steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(data) }] }] }),
}) as Response;

const l = (s: string) => ({ en: s, cs: `${s} (cs)` });

describe('buildDraft', () => {
  it.each(['article', 'quiz', 'action'] as const)('builds a valid %s draft without a key (mock mode) and marks CS for translation', async (type) => {
    const draft = await buildDraft({ chunk, sentenceIndex: 0, type }, off, 'system');
    expect(MissionSchema.parse(draft)).toBeTruthy();
    expect(draft).toMatchObject({ type, status: 'draft', origin: 'ai', sources: ['vacation/slide-2'] });
    expect(JSON.stringify(draft)).toContain('Plan the team vacation in January.');
    expect(draft.title.cs.startsWith(CS_TRANSLATE_MARK)).toBe(true);
    if (draft.type === 'article') expect(draft.config.body.cs.startsWith(CS_TRANSLATE_MARK)).toBe(true);
    if (draft.type === 'action') expect(draft.config.instruction.cs.startsWith(CS_TRANSLATE_MARK)).toBe(true);
    if (draft.type === 'quiz') {
      expect(draft.config.questions[0].q.cs.startsWith(CS_TRANSLATE_MARK)).toBe(true);
      expect(draft.config.questions[0].explain.cs.startsWith(CS_TRANSLATE_MARK)).toBe(true);
    }
  });

  it('is deterministic in mock mode', async () => {
    const a = await buildDraft({ chunk, sentenceIndex: 0, type: 'quiz' }, off, 's');
    expect(await buildDraft({ chunk, sentenceIndex: 0, type: 'quiz' }, off, 's')).toEqual(a);
  });

  it('uses a typed fact instead of a sentence', async () => {
    const draft = await buildDraft({ chunk, fact: 'New leaders meet their HRBP in week one.', type: 'article' }, off, 's');
    expect(JSON.stringify(draft)).toContain('New leaders meet their HRBP in week one.');
    expect(draft.sources).toEqual(['vacation/slide-2']);
  });

  it('sends Gemini at most one sentence of the source and our own prompt', async () => {
    const fetch = vi.fn(async () => geminiReply({
      topic: 'hr', title: l('Plan vacation'), summary: l('When to plan'), body: l('Plan it in **January**.'),
    }));
    const draft = await buildDraft({ chunk, sentenceIndex: 1, type: 'article' }, { apiKey: 'k', models: ['m'], fetch }, 'system');
    const sent = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).input as string;
    const excerpt = sent.match(/Source sentence: "(.*)"/)![1];
    expect(excerpt.length).toBeLessThanOrEqual(MAX_EXCERPT_CHARS);
    expect(sent).not.toContain('Approve it by March');
    expect(draft).toMatchObject({ type: 'article', topic: 'hr', title: l('Plan vacation'), status: 'draft', origin: 'ai' });
    expect(draft.type === 'article' && draft.config.body.cs).toBe('Plan it in **January**. (cs)');
    expect(draft.summary.cs).toBe(`When to plan (cs) ${CS_REVIEW_MARK}`);
  });

  it('sends only the first sentence when a chunk sentence holds two', async () => {
    const fetch = vi.fn(async () => geminiReply({ topic: 'hr', title: l('t'), summary: l('s'), body: l('b') }));
    await buildDraft({ chunk, sentenceIndex: 0, type: 'article' }, { apiKey: 'k', models: ['m'], fetch }, 's');
    const sent = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).input as string;
    expect(sent).toContain('"Plan the team vacation in January."');
    expect(sent).not.toContain('March');
  });

  it('builds an action from Gemini output', async () => {
    const fetch = vi.fn(async () => geminiReply({ topic: 'hr', title: l('Plan it'), summary: l('Do it'), instruction: l('Draft the vacation plan with your team.') }));
    const draft = await buildDraft({ chunk, sentenceIndex: 0, type: 'action' }, { apiKey: 'k', models: ['m'], fetch }, 's');
    expect(draft).toMatchObject({ type: 'action', config: { instruction: l('Draft the vacation plan with your team.'), proof: 'note' } });
  });

  it('sends a typed fact in the prompt with no excerpt and no slide title', async () => {
    const fetch = vi.fn(async () => geminiReply({ topic: 'hr', title: l('t'), summary: l('s'), body: l('b') }));
    await buildDraft({ chunk, fact: 'Leaders meet their HRBP in week one.', type: 'article' }, { apiKey: 'k', models: ['m'], fetch }, 's');
    const sent = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).input as string;
    expect(sent).toContain('Fact: "Leaders meet their HRBP in week one."');
    expect(sent).not.toContain('Source sentence');
    expect(sent).not.toContain('Planning vacation');
  });

  it('builds a quiz from Gemini output', async () => {
    const fetch = vi.fn(async () => geminiReply({
      topic: 'hr', title: l('Quiz'), summary: l('Check'),
      question: { q: l('When?'), options: [l('January'), l('June'), l('Never')], correct: 0, explain: l('In January.') },
    }));
    const draft = await buildDraft({ chunk, sentenceIndex: 0, type: 'quiz' }, { apiKey: 'k', models: ['m'], fetch }, 's');
    expect(MissionSchema.parse(draft)).toBeTruthy();
    expect(draft.type === 'quiz' && draft.config.questions[0].correct).toBe(0);
  });

  it('falls back to the mock draft when Gemini fails or returns nonsense', async () => {
    const down = vi.fn(async () => ({ ok: false, status: 503 }) as Response);
    const a = await buildDraft({ chunk, sentenceIndex: 0, type: 'quiz' }, { apiKey: 'k', models: ['m'], fetch: down, log: () => {} }, 's');
    expect(a).toEqual(await buildDraft({ chunk, sentenceIndex: 0, type: 'quiz' }, off, 's'));
    const bad = vi.fn(async () => geminiReply({ topic: 'hr', title: l('t'), summary: l('s'),
      question: { q: l('q'), options: [l('a'), l('b')], correct: 5, explain: l('e') } }));
    const b = await buildDraft({ chunk, sentenceIndex: 0, type: 'quiz' }, { apiKey: 'k', models: ['m'], fetch: bad, log: () => {} }, 's');
    expect(MissionSchema.parse(b)).toBeTruthy();
  });
});
