import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generateJson, generateText, llmConfigFromEnv, llmEnabled, MAX_EXCERPT_CHARS, MAX_MATERIAL_CHARS, oneSentence, type LlmConfig, type LlmLog } from './llm';

type Call = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/** A fake fetch that answers from a list of canned responses and records each request. */
function fakeFetch(responses: (number | { status: number; json?: unknown } | 'hang')[]) {
  const calls: Call[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
    const next = responses.shift() ?? 500;
    if (next === 'hang') {
      return new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(init.signal!.reason)));
    }
    const { status, json } = typeof next === 'number' ? { status: next, json: undefined } : next;
    return new Response(json === undefined ? '' : JSON.stringify(json), { status });
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const answer = (text: string, model = 'm1') => ({
  status: 200,
  json: { status: 'completed', model, usage: { total_tokens: 12 }, steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text }] }] },
});

const config = (fetch: typeof globalThis.fetch, extra: Partial<LlmConfig> = {}): LlmConfig & { logs: LlmLog[] } => {
  const logs: LlmLog[] = [];
  return { apiKey: 'test-key', models: ['m1', 'm2'], fetch, timeoutMs: 50, log: (e) => logs.push(e), logs, ...extra };
};

describe('oneSentence', () => {
  it('keeps only the first sentence', () => {
    expect(oneSentence('Plan vacation in January. Approve it by March.')).toBe('Plan vacation in January.');
  });

  it('collapses whitespace and handles text without a full stop', () => {
    expect(oneSentence('  Talk to your\n HRBP first  ')).toBe('Talk to your HRBP first');
  });

  it(`cuts at a word boundary to at most ${MAX_EXCERPT_CHARS} characters`, () => {
    const long = `${'word '.repeat(100)}end.`;
    const cut = oneSentence(long);
    expect(cut.length).toBeLessThanOrEqual(MAX_EXCERPT_CHARS);
    expect(cut.endsWith('word')).toBe(true);
  });
});

describe('llmEnabled and config', () => {
  it('is off without a key or with the dummy key', () => {
    expect(llmEnabled({ models: ['m'] })).toBe(false);
    expect(llmEnabled({ apiKey: 'changeme', models: ['m'] })).toBe(false);
    expect(llmEnabled({ apiKey: 'real', models: ['m'] })).toBe(true);
  });

  it('reads the key and a comma-separated model list from the environment', () => {
    const c = llmConfigFromEnv({ LLM_API_KEY: 'k', LLM_MODEL: 'a, b' });
    expect(c.apiKey).toBe('k');
    expect(c.models).toEqual(['a', 'b']);
    expect(llmConfigFromEnv({}).models.length).toBeGreaterThan(0);
  });
});

describe('generateText', () => {
  it('returns disabled without calling the network when there is no key', async () => {
    const f = fakeFetch([]);
    expect(await generateText({ system: 's', prompt: 'p' }, config(f.fn, { apiKey: undefined }))).toEqual({ ok: false, reason: 'disabled' });
    expect(f.calls).toHaveLength(0);
  });

  it('sends a stateless Interactions request and returns the model text', async () => {
    const f = fakeFetch([answer('Ask your HRBP.')]);
    const result = await generateText({ system: 'Be brief.', prompt: 'Who helps with hiring?' }, config(f.fn));
    expect(result).toMatchObject({ ok: true, text: 'Ask your HRBP.', model: 'm1' });
    const [call] = f.calls;
    expect(call.url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    expect(call.headers['x-goog-api-key']).toBe('test-key');
    expect(call.body).toMatchObject({ model: 'm1', system_instruction: 'Be brief.', store: false });
    expect(call.body.input).toBe('Who helps with hiring?');
  });

  it('adds the excerpt as one quoted source sentence', async () => {
    const f = fakeFetch([answer('ok')]);
    await generateText({ system: 's', prompt: 'Q?', excerpt: 'Plan vacation in January.' }, config(f.fn));
    expect(f.calls[0].body.input).toBe('Q?\n\nSource sentence: "Plan vacation in January."');
  });

  it('adds passages of material numbered, so the model can cite them', async () => {
    const f = fakeFetch([answer('ok')]);
    await generateText({ system: 's', prompt: 'Q?', material: ['Plan vacation in January. Approve it by March.', 'Talk to HR.'] }, config(f.fn));
    expect(f.calls[0].body.input).toBe('Q?\n\nSource passages:\n[1] Plan vacation in January. Approve it by March.\n[2] Talk to HR.');
  });

  it('refuses more material than the cap before any network call', async () => {
    const f = fakeFetch([answer('ok')]);
    const half = 'x'.repeat(MAX_MATERIAL_CHARS / 2 + 1);
    await expect(generateText({ system: 's', prompt: 'p', material: [half, half] }, config(f.fn))).rejects.toThrow(/at most/);
    await expect(generateText({ system: 's', prompt: 'p', excerpt: 'x'.repeat(MAX_MATERIAL_CHARS + 1) }, config(f.fn))).rejects.toThrow(/at most/);
    expect(f.calls).toHaveLength(0);
  });

  it('moves to the next model when one is busy or missing', async () => {
    const f = fakeFetch([503, answer('from m2', 'm2')]);
    expect(await generateText({ system: 's', prompt: 'p' }, config(f.fn))).toMatchObject({ ok: true, text: 'from m2', model: 'm2' });
    expect(f.calls.map((c) => c.body.model)).toEqual(['m1', 'm2']);
    const g = fakeFetch([404, answer('ok', 'm2')]);
    expect((await generateText({ system: 's', prompt: 'p' }, config(g.fn))).ok).toBe(true);
  });

  it('moves to the next model after a timeout', async () => {
    const f = fakeFetch(['hang', answer('late but fine', 'm2')]);
    expect(await generateText({ system: 's', prompt: 'p' }, config(f.fn))).toMatchObject({ ok: true, model: 'm2' });
  });

  it('gives up with unavailable when every model fails', async () => {
    const f = fakeFetch([503, 429]);
    expect(await generateText({ system: 's', prompt: 'p' }, config(f.fn))).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('stops at once on a key or request error instead of trying other models', async () => {
    const f = fakeFetch([403, answer('never')]);
    expect(await generateText({ system: 's', prompt: 'p' }, config(f.fn))).toEqual({ ok: false, reason: 'rejected' });
    expect(f.calls).toHaveLength(1);
  });

  it('logs model, time, tokens and outcome but never the key or the prompt', async () => {
    const f = fakeFetch([503, answer('ok', 'm2')]);
    const c = config(f.fn);
    await generateText({ system: 'secret system', prompt: 'secret prompt' }, c);
    expect(c.logs.map((l) => l.outcome)).toEqual(['unavailable', 'ok']);
    expect(c.logs[1]).toMatchObject({ model: 'm2', tokens: 12 });
    const logged = JSON.stringify(c.logs);
    expect(logged).not.toContain('test-key');
    expect(logged).not.toContain('secret');
  });
});

describe('generateJson', () => {
  const Schema = z.object({ en: z.string(), cs: z.string() });

  it('asks for JSON with the schema and returns validated data', async () => {
    const f = fakeFetch([answer('{"en":"team","cs":"tým"}')]);
    const result = await generateJson(Schema, { system: 's', prompt: 'p' }, config(f.fn));
    expect(result).toMatchObject({ ok: true, data: { en: 'team', cs: 'tým' } });
    const format = f.calls[0].body.response_format as { mime_type: string; schema: { properties: object } };
    expect(format.mime_type).toBe('application/json');
    expect(Object.keys(format.schema.properties)).toEqual(['en', 'cs']);
    expect(format.schema).not.toHaveProperty('$schema');
  });

  it('reports invalid when the model output does not match the schema', async () => {
    const f = fakeFetch([answer('{"en":"team"}')]);
    expect(await generateJson(Schema, { system: 's', prompt: 'p' }, config(f.fn))).toEqual({ ok: false, reason: 'invalid' });
    const g = fakeFetch([answer('not json')]);
    expect(await generateJson(Schema, { system: 's', prompt: 'p' }, config(g.fn))).toEqual({ ok: false, reason: 'invalid' });
  });
});
