import { existsSync } from 'node:fs';
import { createApp } from './app';
import { loadEnv, requireEnv } from './env';
import { JOURNEYS_DIR, PROGRESS_FILE, USERS_FILE } from './storage';

loadEnv();
const port = Number(process.env.PORT ?? 3001);
if (!existsSync(USERS_FILE)) console.warn(`No test logins in ${USERS_FILE}. Run: make setup`);

createApp({ journeysDir: JOURNEYS_DIR, usersFile: USERS_FILE, progressFile: PROGRESS_FILE, secret: requireEnv('JWT_SECRET') })
  .listen(port, () => console.log(`API on http://localhost:${port}`));
