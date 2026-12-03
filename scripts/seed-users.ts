// Seeds the test logins (leader, hr, manager, admin) from .env into data/runtime/users.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadEnv } from '../src/server/env';
import { buildSeedUsers } from '../src/server/seed';
import { USERS_FILE } from '../src/server/storage';

loadEnv();
const users = buildSeedUsers(process.env);
mkdirSync(dirname(USERS_FILE), { recursive: true });
writeFileSync(USERS_FILE, JSON.stringify(users, null, 2) + '\n');
console.log(`Seeded ${users.length} test logins in ${USERS_FILE}: ${users.map((u) => `${u.username} (${u.role})`).join(', ')}`);
