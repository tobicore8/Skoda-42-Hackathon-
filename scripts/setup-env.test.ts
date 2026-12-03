import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const cli = resolve('node_modules/tsx/dist/cli.mjs');
const script = fileURLToPath(new URL('./setup-env.ts', import.meta.url));
const template = 'APP_LEADER_USER=leader\r\nJWT_SECRET=example-value\r\nPORT=3001\r\n';
const folders: string[] = [];

function fixture() {
  const cwd = mkdtempSync(join(tmpdir(), 'setup-env-test-'));
  folders.push(cwd);
  writeFileSync(join(cwd, '.env.example'), template);
  return { cwd, env: join(cwd, '.env') };
}

function runSetup(cwd: string) {
  const result = spawnSync(process.execPath, [cli, script], { cwd, encoding: 'utf8' });
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
  expect(result.stdout).toBe('');
}

afterEach(() => {
  for (const cwd of folders.splice(0)) {
    rmSync(join(cwd, '.env'), { force: true });
    rmSync(join(cwd, '.env.example'), { force: true });
    rmdirSync(cwd);
  }
});

describe('setup environment', () => {
  it('creates a unique signing secret per setup and preserves the template', () => {
    const first = fixture();
    const second = fixture();
    runSetup(first.cwd);
    runSetup(second.cwd);
    const contents = readFileSync(first.env, 'utf8');
    const other = readFileSync(second.env, 'utf8');
    expect(contents).toMatch(/^JWT_SECRET=[a-f0-9]{64}\r?$/m);
    expect(other).toMatch(/^JWT_SECRET=[a-f0-9]{64}\r?$/m);
    expect(contents.replace(/JWT_SECRET=[a-f0-9]{64}/, 'JWT_SECRET=example-value')).toBe(template);
    expect(contents === other).toBe(false);
    expect(readFileSync(join(first.cwd, '.env.example'), 'utf8')).toBe(template);
  });

  it('preserves an existing .env byte for byte', () => {
    const { cwd, env } = fixture();
    const existing = 'JWT_SECRET=local-value\r\n# preserved\r\n';
    writeFileSync(env, existing);
    runSetup(cwd);
    expect(readFileSync(env, 'utf8')).toBe(existing);
  });
});
