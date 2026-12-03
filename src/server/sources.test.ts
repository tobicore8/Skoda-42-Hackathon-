import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { buildSeedUsers } from './seed';

const dir = mkdtempSync(join(tmpdir(), 'sources-'));
const usersFile = join(dir, 'users.json');
writeFileSync(usersFile, JSON.stringify(buildSeedUsers({
  APP_LEADER_USER: 'leader', APP_LEADER_PASSWORD: 'pw',
  APP_HR_USER: 'hr', APP_HR_PASSWORD: 'pw',
  APP_MANAGER_USER: 'manager', APP_MANAGER_PASSWORD: 'pw',
  APP_ADMIN_USER: 'admin', APP_ADMIN_PASSWORD: 'pw',
})));
const knowledgeFile = join(dir, 'knowledge.json');
writeFileSync(knowledgeFile, JSON.stringify({
  version: 1, units: [], skipped: [], redactions: 0,
  chunks: [{ id: 'demo/slide-2', unit: 'demo', kind: 'slide', label: 'Demo, slide 2', title: 'Secret title',
    text: 'Secret body text.', sentences: ['Secret body text.'] }],
}));

const start = (file: string) => {
  const server = createApp({ journeysDir: 'config/journeys', usersFile, progressFile: join(dir, 'progress.json'),
    secret: 's', assistant: { knowledgeFile: file, llm: { models: ['m'] }, system: '' } }).listen(0);
  return { server, base: `http://localhost:${(server.address() as AddressInfo).port}` };
};
const withData = start(knowledgeFile);
const withoutData = start(join(dir, 'missing.json'));
const brokenFile = join(dir, 'broken.json');
writeFileSync(brokenFile, '{ not json');
const broken = start(brokenFile);
afterAll(() => { withData.server.close(); withoutData.server.close(); broken.server.close(); });

async function token(base: string) {
  const res = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'leader', password: 'pw' }) });
  return (await res.json()).token as string;
}

describe('GET /api/sources', () => {
  it('needs a login', async () => {
    expect((await fetch(`${withData.base}/api/sources`)).status).toBe(401);
  });

  it('returns only the labels by source id, never the text', async () => {
    const res = await fetch(`${withData.base}/api/sources`, { headers: { authorization: `Bearer ${await token(withData.base)}` } });
    const body = await res.json();
    expect(body).toEqual({ 'demo/slide-2': 'Demo, slide 2' });
    expect(JSON.stringify(body)).not.toContain('Secret');
  });

  it('returns an empty map when make ingest has not run', async () => {
    const res = await fetch(`${withoutData.base}/api/sources`, { headers: { authorization: `Bearer ${await token(withoutData.base)}` } });
    expect(await res.json()).toEqual({});
  });

  it('returns an empty map when knowledge.json is broken', async () => {
    const res = await fetch(`${broken.base}/api/sources`, { headers: { authorization: `Bearer ${await token(broken.base)}` } });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({});
  });
});
