// AI mission builder (#41): turns one source sentence (or a fact HR typed) into a draft mission in EN and CS.
// By design a draft is built around one picked sentence (one fact per mission). Without a key, or when Gemini
// fails, a deterministic draft is built from the sentence itself. Drafts never go live without HR.
import { z } from 'zod';
import type { KnowledgeChunk } from '../../pipelines/knowledge';
import { L10nSchema, MissionSchema, TopicSchema } from '../shared/schemas';
import type { Mission } from '../shared/types';
import { generateJson, oneSentence, type LlmConfig } from './llm';

export const PROMPT_FILE = 'config/prompts/mission-builder.md';
export const DRAFT_TYPES = ['article', 'quiz', 'action'] as const;
export type DraftType = (typeof DRAFT_TYPES)[number];

/** Stays in the Czech summary until HR removes it, so an unchecked translation is visible even after publishing. */
export const CS_REVIEW_MARK = '[AI: ke kontrole rodilým mluvčím]';
/** Marks untranslated text in mock (non-AI) Czech fields so it never pretends to be finished Czech (#136). */
export const CS_TRANSLATE_MARK = '[K překladu]';

export interface DraftRequest { chunk?: KnowledgeChunk; type: DraftType; sentenceIndex?: number; fact?: string }

const Common = { topic: TopicSchema, title: L10nSchema, summary: L10nSchema };
const Shapes = {
  article: z.object({ ...Common, body: L10nSchema }),
  action: z.object({ ...Common, instruction: L10nSchema }),
  quiz: z.object({
    ...Common,
    question: z.object({ q: L10nSchema, options: z.array(L10nSchema).min(2).max(4), correct: z.number().int().min(0), explain: L10nSchema }),
  }),
};

const TASK: Record<DraftType, string> = {
  article: 'Write a short article mission (body: 60 to 120 words of markdown) that explains the fact.',
  action: 'Write a real-life action mission: one concrete thing the leader does at work this week based on the fact (instruction: 1 to 3 sentences).',
  quiz: 'Write a quiz mission with one multiple-choice question about the fact: 3 options, `correct` is the index of the right one.',
};

export async function buildDraft(request: DraftRequest, llm: LlmConfig, system: string): Promise<Mission> {
  const { chunk, type } = request;
  const fact = request.fact?.trim() ?? oneSentence(chunk?.sentences[request.sentenceIndex ?? 0] ?? '');
  const base = {
    id: `ai-${type}-${chunk ? chunk.id.replace(/[^a-z0-9]+/g, '-') : 'typed-fact'}`,
    type, xp: type === 'article' ? 10 : 15, estMinutes: 2,
    ...(chunk ? { sources: [chunk.id] } : {}), status: 'draft' as const, origin: 'ai' as const,
  };
  // Only TASK (our text) and one sentence: the slide title is organizer text too, so it is not sent.
  const prompt = TASK[type];
  // A fact typed by HR is our own text and goes in the prompt; organizer text goes in `excerpt` (one sentence).
  const result = await generateJson(Shapes[type] as z.ZodType<z.infer<(typeof Shapes)[DraftType]>>,
    request.fact ? { system, prompt: `${prompt}\nFact: "${fact}"` } : { system, prompt, excerpt: fact }, llm);
  if (result.ok) {
    const { topic, title, summary, ...rest } = result.data;
    const config = 'body' in rest ? { body: rest.body }
      : 'instruction' in rest ? { instruction: rest.instruction, proof: 'note' as const } : { questions: [rest.question] };
    const marked = { ...summary, cs: `${summary.cs} ${CS_REVIEW_MARK}` };
    const mission = MissionSchema.safeParse({ ...base, topic, title, summary: marked, config });
    if (mission.success) return mission.data as Mission;
  }
  return mockDraft(base, fact, chunk?.title ?? fact);
}

// Without an AI key, mark every Czech field clearly for translation so it never pretends to be Czech (#136).
function mockDraft(base: Omit<Mission, 'type' | 'topic' | 'title' | 'summary' | 'config'> & { type: DraftType }, fact: string, title: string): Mission {
  const toTranslate = (s: string) => ({ en: s, cs: `${CS_TRANSLATE_MARK} ${s}` });
  const common = { ...base, topic: 'leadership' as const, title: toTranslate(title) };
  if (base.type === 'action') {
    return {
      ...common, type: 'action',
      summary: { en: 'Draft built without AI. Rewrite before publishing.', cs: 'Koncept vytvořený bez AI. Před zveřejněním přepište.' },
      config: { instruction: { en: `Put this into practice this week: ${fact}`, cs: `${CS_TRANSLATE_MARK} Vyzkoušejte to tento týden v praxi: ${fact}` }, proof: 'note' },
    };
  }
  if (base.type === 'article') {
    return {
      ...common, type: 'article',
      summary: { en: 'Draft built without AI. Rewrite before publishing.', cs: 'Koncept vytvořený bez AI. Před zveřejněním přepište.' },
      config: { body: toTranslate(fact) },
    };
  }
  return {
    ...common, type: 'quiz',
    summary: { en: 'Draft built without AI. Rewrite before publishing.', cs: 'Koncept vytvořený bez AI. Před zveřejněním přepište.' },
    config: {
      questions: [{
        q: { en: `Is this correct? "${fact}"`, cs: `${CS_TRANSLATE_MARK} Je to pravda? „${fact}“` },
        options: [{ en: 'Yes', cs: 'Ano' }, { en: 'No', cs: 'Ne' }],
        correct: 0,
        explain: toTranslate(fact),
      }],
    },
  };
}
