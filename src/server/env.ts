import { existsSync } from 'node:fs';

/** Loads .env from the repository root if it exists. Variables already set in the shell win. */
export function loadEnv(file = '.env'): void {
  if (existsSync(file)) process.loadEnvFile(file);
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env (make setup does this).`);
  return value;
}
