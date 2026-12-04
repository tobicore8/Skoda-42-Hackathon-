// The onboarding assistant: retrieval on our server, Gemini for the wording.
// Gemini gets the question, the text of the mission on screen (our own content, see screen.ts) and the best
// matching passages of the organizer material (the organizers lifted the one-sentence limit on 4 Dec).
// Without a key, or when Gemini fails, the best sentence of the material is shown instead.
import { z } from 'zod';
import { generateJson, llmEnabled, type LlmConfig } from './llm';
import { formatExcerpt, meetsRetrievalThreshold, rankSentences, type KnowledgeIndex } from './retrieval';
import type { KnowledgeChunk } from '../../pipelines/knowledge';

export const PROMPT_FILE = 'config/prompts/assistant.md';
const NO_ANSWER = 'NO_ANSWER';
const LANGUAGE = { en: 'English', cs: 'Czech' } as const;
/** Passages of the material sent with a question, and the length of each. */
export const PASSAGES = 3;
const PASSAGE_CHARS = 1200;

export interface AssistantQuestion {
  question: string;
  locale: 'en' | 'cs';
  /** Our own text that helps the search, e.g. the quiz question. Never the answer options. */
  context?: string;
  /** The mission open on screen. The server looks up its text; the browser sends ids only. */
  screen?: { journeyId: string; missionId: string };
}
export interface SourceRef { id: string; label: string }
export interface AssistantAnswer {
  /** llm = worded by Gemini, retrieval = best passage from the material, none = no answer found. */
  mode: 'llm' | 'retrieval' | 'none';
  answer: string | null;
  sources: SourceRef[];   // what the answer is based on
  related: SourceRef[];   // other passages that matched
  /** True when the answer draws on the mission on screen. */
  fromScreen?: boolean;
}
export interface AssistantDeps { index: KnowledgeIndex; llm: LlmConfig; system: string; screenText?: string }

const ref = (chunk: KnowledgeChunk): SourceRef => ({ id: chunk.id, label: chunk.label });
const Terms = z.object({ terms: z.string() });
/** used: 0 = the screen, 1..n = the numbered passages. */
const Reply = z.object({ answer: z.string(), used: z.array(z.number().int()) });

export async function answerQuestion(q: AssistantQuestion, deps: AssistantDeps): Promise<AssistantAnswer> {
  const useLlm = llmEnabled(deps.llm);
  const query = q.context ? `${q.question} ${q.context}` : q.question;

  // The material is English and uses its own words ("requisition", not "hire"). With a key, Gemini turns the
  // question (and nothing else) into a few English search terms. They count half in the ranking.
  let ranked = rankSentences(deps.index, query);
  if (useLlm) {
    const terms = await generateJson(Terms, {
      system: 'Translate the key words of the question into English search keywords for an onboarding handbook for team leaders: '
        + '2 to 6 words. Leave out question words (when, how, who, what) and words about time. '
        + 'Add a synonym only where a handbook would likely use another word. Return only the keywords.',
      prompt: q.question,
      maxOutputTokens: 100,
    }, deps.llm);
    if (terms.ok) ranked = rankSentences(deps.index, query, terms.data.terms);
  }
  const chunks = [...new Set(ranked.map((r) => r.chunk))];
  if (!chunks.length && !deps.screenText) return { mode: 'none', answer: null, sources: [], related: [] };

  if (useLlm) {
    const passages = chunks.slice(0, PASSAGES);
    const prompt = [
      `Leader's question: ${q.question}`,
      q.context ? `Quiz question on screen: ${q.context}` : '',
      deps.screenText ? `On screen now (source 0):\n${deps.screenText}` : 'Nothing is open on screen.',
    ].filter(Boolean).join('\n\n');
    const result = await generateJson(Reply, {
      system: deps.system.replaceAll('{{language}}', LANGUAGE[q.locale]),
      prompt,
      material: passages.map((c) => formatExcerpt(c.text, PASSAGE_CHARS)),
      maxOutputTokens: 600,
    }, deps.llm);
    if (result.ok) {
      const answer = result.data.answer.trim();
      if (!answer || answer === NO_ANSWER) return { mode: 'none', answer: null, sources: [], related: chunks.slice(0, 3).map(ref) };
      const used = new Set(result.data.used);
      const sources = passages.filter((_, i) => used.has(i + 1));
      const related = chunks.filter((c) => !sources.includes(c)).slice(0, 2).map(ref);
      const fromScreen = Boolean(deps.screenText) && used.has(0);
      return { mode: 'llm', answer, sources: sources.map(ref), related, ...(fromScreen ? { fromScreen } : {}) };
    }
  }
  // Retrieval-only: require a strong match and show at most a short, cleanly spaced excerpt (#133).
  const best = ranked[0];
  if (!best || !meetsRetrievalThreshold(best)) return { mode: 'none', answer: null, sources: [], related: [] };
  return { mode: 'retrieval', answer: formatExcerpt(best.sentence), sources: [ref(best.chunk)], related: chunks.slice(1, 3).map(ref) };
}

/** Sliding-window limit per user, kept in memory. Protects the Gemini quota. */
export class RateLimiter {
  private readonly seen = new Map<string, number[]>();
  constructor(private readonly max: number, private readonly windowMs: number) {}

  allow(user: string, now = Date.now()): boolean {
    const recent = (this.seen.get(user) ?? []).filter((t) => t > now - this.windowMs);
    if (recent.length >= this.max) {
      this.seen.set(user, recent);
      return false;
    }
    recent.push(now);
    this.seen.set(user, recent);
    return true;
  }

  reset(user: string): void {
    this.seen.delete(user);
  }
}
