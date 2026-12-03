import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import { describe, expect, it } from 'vitest';
import { knowledgeWarning, listenError } from './startup';

const file = (content: string) => {
  const target = path.join(mkdtempSync(path.join(tmpdir(), 'startup-')), 'knowledge.json');
  writeFileSync(target, content);
  return target;
};
const NO_MATERIAL = 'assistant has no material: put the files in data/raw/ and run make ingest';

describe('knowledgeWarning', () => {
  it('warns for a knowledge base with 0 chunks', () => {
    expect(knowledgeWarning(file('{"version":1,"units":[],"chunks":[]}'))).toContain(NO_MATERIAL);
  });

  it('warns for a missing or unreadable file instead of crashing', () => {
    expect(knowledgeWarning('does-not-exist.json')).toContain(NO_MATERIAL);
    expect(knowledgeWarning(file('not json'))).toContain(NO_MATERIAL);
  });

  it('is silent when there are chunks', () => {
    expect(knowledgeWarning(file('{"chunks":[{"id":"a"}]}'))).toBeUndefined();
  });
});

describe('listenError', () => {
  it('explains a busy port, as reported by Express listen', async () => {
    const first = express().listen(0);
    await new Promise((resolve) => first.once('listening', resolve));
    const { port } = first.address() as AddressInfo;
    const error = await new Promise<Error | undefined>((resolve) => { express().listen(port, resolve); });
    first.close();
    expect(listenError(port, error!)).toBe(`Port ${port} is already in use. Stop the other program or change PORT in .env.`);
  });

  it('keeps the reason of any other error', () => {
    expect(listenError(80, new Error('listen EACCES'))).toBe('Could not start the API on port 80: listen EACCES');
  });
});

describe('server start', () => {
  it('exits 1 with the message when the port is busy', async () => {
    const first = express().listen(0);
    await new Promise((resolve) => first.once('listening', resolve));
    const { port } = first.address() as AddressInfo;
    const run = spawnSync(process.execPath, ['--import', 'tsx', 'src/server/index.ts'], {
      encoding: 'utf8', timeout: 20_000, env: { ...process.env, PORT: String(port), JWT_SECRET: 'test', LLM_API_KEY: '' },
    });
    first.close();
    expect(run.stderr).toContain(`Port ${port} is already in use`);
    expect(run.status).toBe(1);
  }, 30_000);
});
