// Server-side language model client. Every AI feature (assistant #21, mission builder #41, quiz help #42) uses it.
// Today it talks to Google Gemini through the Interactions API. In production Škoda would plug in its own model:
// only callGemini() knows about Gemini, the rest of the app sees generateText() and generateJson().
//
// Rules (docs/KICKOFF.md section 7):
// - Organizer material goes in `excerpt` or `material`, at most MAX_MATERIAL_CHARS per request. The organizers
//   lifted the earlier one-sentence limit on 4 Dec; the cap keeps requests small and fast.
// - Never send personal data (names, ids, reflections, progress, events).
// - The key stays on the server. Logs hold model, time, tokens and outcome only.
// - Callers must handle { ok: false } with their mock path, so the app works without a key.
import { z } from 'zod';

export const MAX_EXCERPT_CHARS = 300;
/** Upper limit for organizer material (excerpt plus passages) in one request. */
export const MAX_MATERIAL_CHARS = 6000;
export const DEFAULT_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const API_REVISION = '2026-05-20';
const DUMMY_KEYS = new Set(['', 'changeme']);

export interface LlmConfig {
  apiKey?: string;
  /** Tried in order. A busy, missing or slow model moves on to the next one. */
  models: string[];
  fetch?: typeof fetch;
  timeoutMs?: number;
  log?: (entry: LlmLog) => void;
}

export type LlmOutcome = 'ok' | 'unavailable' | 'timeout' | 'rejected' | 'invalid';
export interface LlmLog { model: string; ms: number; tokens?: number; outcome: LlmOutcome; status?: number }

export interface LlmRequest {
  system: string;
  prompt: string;
  /** One sentence of organizer material (Draft with AI works from one picked sentence). */
  excerpt?: string;
  /** Passages of organizer material, sent numbered [1], [2], ... so the model can say which it used. */
  material?: string[];
  maxOutputTokens?: number;
}

export type LlmFailure = { ok: false; reason: 'disabled' | 'unavailable' | 'rejected' | 'invalid' };
export type LlmText = { ok: true; text: string; model: string; ms: number } | LlmFailure;
export type LlmJson<T> = { ok: true; data: T; model: string; ms: number } | LlmFailure;

export function llmConfigFromEnv(env: Record<string, string | undefined> = process.env): LlmConfig {
  const models = (env.LLM_MODEL ?? '').split(',').map((m) => m.trim()).filter(Boolean);
  return { apiKey: env.LLM_API_KEY, models: models.length ? models : DEFAULT_MODELS };
}

export const llmEnabled = (config: LlmConfig) => !DUMMY_KEYS.has((config.apiKey ?? '').trim());

/** First sentence of a text, whitespace collapsed, cut at a word boundary to MAX_EXCERPT_CHARS. */
export function oneSentence(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const first = flat.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? flat;
  if (first.length <= MAX_EXCERPT_CHARS) return first;
  const cut = first.slice(0, MAX_EXCERPT_CHARS + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).trim();
}

export async function generateText(request: LlmRequest, config: LlmConfig): Promise<LlmText> {
  return run(request, config, undefined);
}

/** Asks for JSON that follows the schema and validates it. Output that does not match counts as 'invalid'. */
export async function generateJson<T>(schema: z.ZodType<T>, request: LlmRequest, config: LlmConfig): Promise<LlmJson<T>> {
  const { $schema: _drop, ...jsonSchema } = z.toJSONSchema(schema) as Record<string, unknown>;
  const result = await run(request, config, { type: 'text', mime_type: 'application/json', schema: jsonSchema });
  if (!result.ok) return result;
  try {
    const parsed = schema.safeParse(JSON.parse(result.text));
    if (parsed.success) return { ok: true, data: parsed.data, model: result.model, ms: result.ms };
  } catch { /* not JSON */ }
  return { ok: false, reason: 'invalid' };
}

async function run(request: LlmRequest, config: LlmConfig, responseFormat: object | undefined): Promise<LlmText> {
  const materialChars = (request.excerpt ?? '').length + (request.material ?? []).reduce((n, m) => n + m.length, 0);
  if (materialChars > MAX_MATERIAL_CHARS) {
    throw new Error(`organizer material must be at most ${MAX_MATERIAL_CHARS} characters per request`);
  }
  if (!llmEnabled(config)) return { ok: false, reason: 'disabled' };

  let input = request.excerpt ? `${request.prompt}\n\nSource sentence: "${request.excerpt.trim()}"` : request.prompt;
  if (request.material?.length) {
    input += `\n\nSource passages:\n${request.material.map((m, i) => `[${i + 1}] ${m.trim()}`).join('\n')}`;
  }
  for (const model of config.models) {
    const attempt = await callGemini(model, request.system, input, request.maxOutputTokens ?? 800, responseFormat, config);
    (config.log ?? defaultLog)(attempt.log);
    if (attempt.log.outcome === 'ok') return { ok: true, text: attempt.text!, model, ms: attempt.log.ms };
    if (attempt.log.outcome === 'rejected') return { ok: false, reason: 'rejected' };
    if (attempt.log.outcome === 'invalid') return { ok: false, reason: 'invalid' };
  }
  return { ok: false, reason: 'unavailable' };
}

/** One request to one Gemini model. Stateless: store=false, so Google keeps no interaction history. */
async function callGemini(model: string, system: string, input: string, maxOutputTokens: number,
  responseFormat: object | undefined, config: LlmConfig): Promise<{ text?: string; log: LlmLog }> {
  const started = Date.now();
  const log = (outcome: LlmOutcome, extra: Partial<LlmLog> = {}): LlmLog => ({ model, ms: Date.now() - started, outcome, ...extra });
  let res: Response;
  try {
    res = await (config.fetch ?? fetch)(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': config.apiKey!, 'Api-Revision': API_REVISION },
      body: JSON.stringify({
        model,
        system_instruction: system,
        input,
        store: false,
        generation_config: { max_output_tokens: maxOutputTokens },
        ...(responseFormat ? { response_format: responseFormat } : {}),
      }),
      signal: AbortSignal.timeout(config.timeoutMs ?? 15_000),
    });
  } catch (error) {
    return { log: log((error as Error).name === 'TimeoutError' ? 'timeout' : 'unavailable') };
  }
  if (res.status === 400 || res.status === 401 || res.status === 403) return { log: log('rejected', { status: res.status }) };
  if (!res.ok) return { log: log('unavailable', { status: res.status }) };

  const body = (await res.json().catch(() => null)) as GeminiInteraction | null;
  const text = body?.steps?.filter((s) => s.type === 'model_output')
    .flatMap((s) => s.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('').trim();
  if (!text) return { log: log('invalid', { status: res.status }) };
  return { text, log: log('ok', { tokens: body?.usage?.total_tokens }) };
}

interface GeminiInteraction {
  steps?: { type: string; content?: { type: string; text?: string }[] }[];
  usage?: { total_tokens?: number };
}

const defaultLog = (entry: LlmLog) => console.info('[llm]', JSON.stringify(entry));
