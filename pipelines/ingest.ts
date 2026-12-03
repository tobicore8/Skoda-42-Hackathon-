// make ingest: reads the unchanged organizer files in data/raw/ and writes data/processed/knowledge.json.
// Safe to run again: the same input gives the same output. Prints counts only, never the text.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildKnowledge } from './knowledge';

const RAW_DIR = 'data/raw';
const OUT_FILE = 'data/processed/knowledge.json';

const { words } = JSON.parse(readFileSync('pipelines/redact.json', 'utf8')) as { words: string[] };
const names = existsSync(RAW_DIR)
  ? readdirSync(RAW_DIR).filter((f) => !f.startsWith('.') && statSync(join(RAW_DIR, f)).isFile())
  : [];

const knowledge = buildKnowledge(names.map((name) => ({ name, data: readFileSync(join(RAW_DIR, name)) })), { redactWords: words });
mkdirSync('data/processed', { recursive: true });
writeFileSync(OUT_FILE, `${JSON.stringify(knowledge, null, 2)}\n`);

if (!names.length) {
  console.log(`No files in ${RAW_DIR}/. Download the Slack files there (see README). Wrote an empty ${OUT_FILE}.`);
} else {
  console.log(`Read ${names.length} files: ${knowledge.units.length} units, ${knowledge.chunks.length} chunks, ${knowledge.redactions} redactions.`);
  for (const s of knowledge.skipped) console.log(`  skipped ${s.file}: ${s.reason}`);
  console.log(`Wrote ${OUT_FILE}.`);
}
