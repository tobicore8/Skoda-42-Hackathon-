import { existsSync, readFileSync } from 'node:fs';
import { PROMPT_FILE } from './assistant';
import { createApp } from './app';
import { loadEnv, requireEnv } from './env';
import { llmConfigFromEnv, llmEnabled } from './llm';
import { KNOWLEDGE_FILE } from './retrieval';
import { knowledgeWarning, listenError } from './startup';
import { JOURNEYS_DIR, PROGRESS_FILE, USERS_FILE } from './storage';

loadEnv();
const port = Number(process.env.PORT ?? 3001);
if (!existsSync(USERS_FILE)) console.warn(`No test logins in ${USERS_FILE}. Run: make setup`);

const warning = knowledgeWarning(KNOWLEDGE_FILE);
if (warning) console.warn(warning);
const llm = llmConfigFromEnv();
console.log(llmEnabled(llm) ? `Assistant: Gemini (${llm.models.join(', ')}) with retrieval fallback` : 'Assistant: retrieval only (no LLM_API_KEY)');
const unlockAll = process.env.NODE_ENV === 'development' || process.env.APP_UNLOCK_ALL === 'true';
if (unlockAll) console.log('Development mode: all published missions are unlocked');

createApp({
  journeysDir: JOURNEYS_DIR, usersFile: USERS_FILE, progressFile: PROGRESS_FILE, secret: requireEnv('JWT_SECRET'),
  unlockAll,
  assistant: { knowledgeFile: KNOWLEDGE_FILE, llm, system: readFileSync(PROMPT_FILE, 'utf8') },
})
  .listen(port, (error) => {
    if (error) {
      console.error(listenError(port, error));
      process.exit(1);
    }
    console.log(`API on http://localhost:${port}`);
  });
