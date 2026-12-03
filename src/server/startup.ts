// Checks and messages for server start.
import { loadKnowledge } from './retrieval';

/** Warning when the assistant has nothing to answer from: file missing, empty or broken. */
export function knowledgeWarning(file: string): string | undefined {
  try {
    if (loadKnowledge(file).chunks.length) return undefined;
  } catch {
    // broken file: same fix, run make ingest again
  }
  return `0 chunks in ${file}. The assistant has no material: put the files in data/raw/ and run make ingest`;
}

export const listenError = (port: number, error: NodeJS.ErrnoException): string =>
  error.code === 'EADDRINUSE'
    ? `Port ${port} is already in use. Stop the other program or change PORT in .env.`
    : `Could not start the API on port ${port}: ${error.message}`;
