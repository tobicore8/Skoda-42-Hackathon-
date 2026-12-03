// Missing topics (#79): questions the assistant could not answer, counted so HR can add a mission for them.
// Only the normalized question is stored, and HR sees a topic only once 2 different leaders asked it.
import type { AppEvent } from '../shared/types';

export const MAX_TOPIC_CHARS = 60;
export const MIN_ASKERS = 2;

// shortcut: small hand-made EN and CS lists; extend them when real questions show noise.
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'am', 'do', 'does', 'did', 'i', 'me', 'my', 'we', 'our', 'you', 'your',
  'how', 'what', 'when', 'where', 'who', 'why', 'which', 'can', 'could', 'should', 'would', 'will', 'must', 'to', 'of', 'in',
  'on', 'for', 'at', 'by', 'with', 'about', 'and', 'or', 'it', 'its', 'this', 'that', 'there', 'any', 'have', 'has', 'need',
  'get', 'please',
  'je', 'jsou', 'se', 'si', 'to', 'co', 'jak', 'kdy', 'kde', 'kdo', 'proč', 'který', 'která', 'které', 'jaký',
  'jaká', 'jaké', 'mám', 'máme', 'můžu', 'mohu', 'musím', 'na', 'v', 've', 'z', 'ze', 'pro', 'o', 'k', 'ke', 's', 'u',
  'bych', 'můj', 'moje', 'mé', 'prosím',
]);

/** Lowercase, no punctuation, no stop words, at most 60 characters (cut at a word). Empty when nothing is left. */
export function normalizeTopic(question: string): string {
  const words = question.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w && !STOP_WORDS.has(w));
  let topic = '';
  for (const word of words) {
    const next = topic ? `${topic} ${word}` : word;
    if (next.length > MAX_TOPIC_CHARS) break;
    topic = next;
  }
  return topic || words.join(' ').slice(0, MAX_TOPIC_CHARS).trim(); // one overlong word is cut instead of dropped
}

export interface MissingTopic { topic: string; count: number; lastAsked: string }

/** Unanswered topics asked by at least MIN_ASKERS different users, most asked first. No user ids in the result. */
export function missingTopics(events: AppEvent[]): MissingTopic[] {
  const groups = new Map<string, { count: number; lastAsked: string; users: Set<string> }>();
  for (const e of events) {
    const topic = e.type === 'assistant_no_answer' ? e.payload?.topic : undefined;
    if (typeof topic !== 'string' || !topic) continue;
    const g = groups.get(topic) ?? { count: 0, lastAsked: e.at, users: new Set<string>() };
    g.count++;
    if (e.at > g.lastAsked) g.lastAsked = e.at;
    g.users.add(e.userId);
    groups.set(topic, g);
  }
  return [...groups]
    .filter(([, g]) => g.users.size >= MIN_ASKERS)
    .map(([topic, { count, lastAsked }]) => ({ topic, count, lastAsked }))
    .sort((a, b) => b.count - a.count || b.lastAsked.localeCompare(a.lastAsked));
}
