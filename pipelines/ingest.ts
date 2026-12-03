// Ingest stub for `make ingest`. Writes an empty knowledge base so the app can start.
// The real pipeline (issue #18) reads data/raw/ and fills chunks. See docs/DATA_NOTES.md.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';

const RAW_DIR = 'data/raw';
const OUT_DIR = 'data/processed';

const sources = existsSync(RAW_DIR) ? readdirSync(RAW_DIR).filter((f) => !f.startsWith('.')) : [];
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(`${OUT_DIR}/knowledge.json`, JSON.stringify({ generatedAt: new Date().toISOString(), chunks: [] }, null, 2) + '\n');

console.log(`Found ${sources.length} files in ${RAW_DIR}. Ingest is a stub: wrote an empty ${OUT_DIR}/knowledge.json.`);
