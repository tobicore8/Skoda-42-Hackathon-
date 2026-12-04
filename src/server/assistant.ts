// The onboarding assistant: retrieval on our server, Gemini for the wording.
// Gemini gets only the question (plus our own quiz text as context) and ONE sentence of organizer
// material (KICKOFF section 7). Without a key, or when Gemini fails, the best passage is shown instead.
import { z } from 'zod';
import { generateJson, generateText, llmEnabled, oneSentence, type LlmConfig } from './llm';
import { formatExcerpt, meetsRetrievalThreshold, rankSentences, type KnowledgeIndex } from './retrieval';
import type { KnowledgeChunk } from '../../pipelines/knowledge';

export const PROMPT_FILE = 'config/prompts/assistant.md';
const NO_ANSWER = 'NO_ANSWER';
const LANGUAGE = { en: 'English', cs: 'Czech' } as const;

export interface AssistantQuestion { question: string; locale: 'en' | 'cs'; context?: string }
export interface SourceRef { id: string; label: string }
export interface AssistantAnswer {
  /** llm = worded by Gemini, retrieval = best passage from the material, none = no answer found. */
  mode: 'llm' | 'retrieval' | 'none';
  answer: string | null;
  sources: SourceRef[];   // what the answer is based on
  related: SourceRef[];   // other passages that matched
}
export interface AssistantDeps { index: KnowledgeIndex; llm: LlmConfig; system: string }

const ref = (chunk: KnowledgeChunk): SourceRef => ({ id: chunk.id, label: chunk.label });
const Terms = z.object({ terms: z.string() });

export async function answerQuestion(q: AssistantQuestion, deps: AssistantDeps): Promise<AssistantAnswer> {
  const useLlm = llmEnabled(deps.llm);
  const query = q.context ? `${q.question} ${q.context}` : q.question;

  // The material is English. For a Czech question, or an English one whose words are not in the material,
  // Gemini turns the question (and nothing else) into a few English search terms. They count half in the ranking.
  // Question words are left out on purpose: "when" made Gemini add "deadline" and "schedule", which found the wrong slide.
  let ranked = rankSentences(deps.index, query);
  if (useLlm && (q.locale === 'cs' || !ranked.length)) {
    const terms = await generateJson(Terms, {
      system: 'Translate the key words of the question into English search keywords for an onboarding handbook for team leaders: '
        + '2 to 6 words. Leave out question words (when, how, who, what) and words about time. '
        + 'Add a synonym only where a handbook would likely use another word. Return only the keywords.',
      prompt: q.question,
      maxOutputTokens: 100,
    }, deps.llm);
    if (terms.ok) ranked = rankSentences(deps.index, query, terms.data.terms);
  }

  // The best single sentence decides the source; other matching slides are listed as related.
  if (!ranked.length) return { mode: 'none', answer: null, sources: [], related: [] };
  const best = ranked[0];
  const chunks = [...new Set(ranked.map((r) => r.chunk))];
  const related = chunks.filter((c) => c !== best.chunk).slice(0, 2).map(ref);

  if (useLlm) {
    const prompt = q.context ? `${q.question}\n\nQuiz question: ${q.context}` : q.question;
    const result = await generateText({
      system: deps.system.replaceAll('{{language}}', LANGUAGE[q.locale]),
      prompt,
      excerpt: oneSentence(best.sentence),
      maxOutputTokens: 300,
    }, deps.llm);
    if (result.ok && result.text.trim() === NO_ANSWER) return { mode: 'none', answer: null, sources: [], related: chunks.slice(0, 3).map(ref) };
    if (result.ok) return { mode: 'llm', answer: result.text.trim(), sources: [ref(best.chunk)], related };
  }
  // Retrieval-only: require a strong match and show at most a short, cleanly spaced excerpt (#133).
  if (!meetsRetrievalThreshold(best)) return { mode: 'none', answer: null, sources: [], related: [] };
  return { mode: 'retrieval', answer: formatExcerpt(best.sentence), sources: [ref(best.chunk)], related };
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
