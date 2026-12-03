// npm run llm:check: one text and one JSON request through the LLM client, to check the key in .env.
// Prints model, time and outcome. Never prints the key. Sends no organizer material.
import { z } from 'zod';
import { generateJson, generateText, llmConfigFromEnv, llmEnabled } from '../src/server/llm';
import { loadEnv } from '../src/server/env';

loadEnv();
const config = llmConfigFromEnv();
if (!llmEnabled(config)) {
  console.log('No LLM_API_KEY in .env: the AI features run in mock mode. That is fine for a demo without a key.');
  process.exit(0);
}
console.log(`Models, in order: ${config.models.join(', ')}`);

const text = await generateText({ system: 'Answer in one short sentence.', prompt: 'Say hello to a new team leader.' }, config);
console.log('text:', text.ok ? `ok (${text.model}, ${text.ms} ms): ${text.text}` : `failed: ${text.reason}`);

const json = await generateJson(z.object({ en: z.string(), cs: z.string() }),
  { system: 'Translate the word. Use Czech for cs.', prompt: 'team' }, config);
console.log('json:', json.ok ? `ok (${json.model}, ${json.ms} ms): ${JSON.stringify(json.data)}` : `failed: ${json.reason}`);
process.exit(text.ok && json.ok ? 0 : 1);
