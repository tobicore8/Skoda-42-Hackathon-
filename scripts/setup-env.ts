import { randomBytes } from 'node:crypto';
import { existsSync, linkSync, mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function setupEnv(): void {
  if (existsSync('.env')) return;

  const template = readFileSync('.env.example', 'utf8');
  const secretLine = /^JWT_SECRET=[^\r\n]*/m;
  if (!secretLine.test(template)) throw new Error('Missing JWT_SECRET in .env.example');

  const directory = mkdtempSync('.env-setup-');
  const pending = join(directory, '.env');
  try {
    const secret = randomBytes(32).toString('hex');
    writeFileSync(pending, template.replace(secretLine, `JWT_SECRET=${secret}`), { mode: 0o600 });
    // Publish a complete file without replacing an .env created by another setup.
    try {
      linkSync(pending, '.env');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  } finally {
    rmSync(pending, { force: true });
    rmdirSync(directory);
  }
}

setupEnv();
