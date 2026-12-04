// Keyword retrieval over data/processed/knowledge.json (BM25). Runs on our server, needs no key.
// The organizer material is English; a small word list maps common Czech question words to English,
// so a Czech question finds English content even in mock mode.
import { existsSync, readFileSync } from 'node:fs';
import type { Knowledge, KnowledgeChunk } from '../../pipelines/knowledge';

export const KNOWLEDGE_FILE = 'data/processed/knowledge.json';

const STOP = new Set([
  'a', 'an', 'the', 'how', 'do', 'does', 'did', 'i', 'is', 'are', 'was', 'what', 'when', 'who', 'whom', 'why', 'where',
  'which', 'should', 'can', 'could', 'my', 'me', 'we', 'our', 'you', 'your', 'to', 'of', 'off', 'in', 'on', 'for', 'and', 'or',
  'be', 'by', 'with', 'it', 'this', 'that', 'at', 'as', 'from', 'must', 'will', 'there', 'if', 'about', 'any', 'have', 'has',
  'want', 'wants', 'help', 'helps', 'somebody', 'someone', 'something', 'anyone', 'get', 'need', 'would', 'like', 'please', 'am',
  // Czech
  'jak', 'kdy', 'co', 'kdo', 'proc', 'kde', 'pro', 'se', 'si', 'na', 'v', 've', 'a', 'je', 'jsou', 'mam', 'muj', 'moje',
  'to', 'ten', 'ta', 'do', 'o', 'z', 'k', 's', 'u', 'po', 'za', 'nebo', 'mi', 'me', 'bych', 'by', 'mam',
  'kdyz', 'chci', 'chce', 'musim', 'musi', 'mit', 'nekoho', 'neco', 'koho', 'jaky', 'jaka', 'jake', 'mezi', 'prosim',
]);

// Czech word stems (accents removed) -> English terms used in the material. Prefix match covers inflection.
const CS_HINTS: [string, string[]][] = [
  ['dovolen', ['vacation']], ['planov', ['plan']], ['naplanov', ['plan']], ['planuj', ['plan']],
  ['tym', ['team']], ['nabor', ['hire', 'recruitment']], ['pozic', ['position']], ['zamestnan', ['employee', 'hire']],
  ['konflikt', ['conflict']], ['problem', ['problem']], ['spor', ['conflict']], ['vanoc', ['christmas']],
  ['let', ['summer']], ['celozavod', ['holiday', 'company']], ['odstavk', ['shutdown', 'holiday']],
  ['manual', ['manual']], ['priruck', ['manual']], ['workshop', ['workshop']], ['schval', ['approve']],
  ['odpocin', ['rest', 'restart']], ['vyhoren', ['burnout']], ['porad', ['meeting']], ['schuzk', ['meeting']],
  ['smen', ['shift']], ['mistr', ['foreman']], ['personalist', ['hr']],
];

const sentencesOf = (chunk: KnowledgeChunk) => (chunk.sentences.length ? chunk.sentences : [chunk.text]);

const K1 = 1.2, B = 0.75;
const bm25 = (tf: number, df: number, n: number, length: number, avg: number) =>
  Math.log(1 + (n - df + 0.5) / (df + 0.5)) * ((tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * length) / (avg || 1))));

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Very small English stemmer: approved/approve -> approv, planning -> plan, teams -> team, recruitment -> recruit. */
function stem(word: string): string {
  if (word.endsWith('ss')) return word;
  for (const suffix of ['ment', 'ing', 'ed', 'es', 's', 'e']) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 3) {
      word = word.slice(0, -suffix.length);
      break;
    }
  }
  return /([b-df-hj-np-tv-z])\1$/.test(word) && !/(ll|ss)$/.test(word) ? word.slice(0, -1) : word;
}

/** Search terms of a text: accent-free, lower case, no stop words, stemmed, Czech stems mapped to English. */
export function tokenize(text: string): string[] {
  return fold(text).split(/[^a-z0-9]+/).flatMap((word) => {
    if (!word || STOP.has(word)) return [];
    const hint = CS_HINTS.find(([prefix]) => word.startsWith(prefix));
    return (hint ? hint[1] : [word]).map(stem);
  });
}

export interface KnowledgeIndex {
  chunks: KnowledgeChunk[];
  terms: Map<string, number>[];   // term frequency per chunk
  lengths: number[];
  avgLength: number;
  df: Map<string, number>;
  /** Per sentence of each chunk: its terms. Sentences are what the one-sentence rule sends to the LLM. */
  sentenceTerms: string[][][];
  sentenceDf: Map<string, number>;
  sentenceCount: number;
  avgSentenceLength: number;
}

/** Title words count twice, because a slide title says what the slide is about. */
export function buildIndex(knowledge: Knowledge): KnowledgeIndex {
  const terms = knowledge.chunks.map((c) => {
    const tf = new Map<string, number>();
    for (const t of [...tokenize(c.title), ...tokenize(c.title), ...tokenize(c.text)]) tf.set(t, (tf.get(t) ?? 0) + 1);
    return tf;
  });
  const lengths = terms.map((tf) => [...tf.values()].reduce((a, b) => a + b, 0));
  const df = new Map<string, number>();
  for (const tf of terms) for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const avgLength = lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0;

  const sentenceTerms = knowledge.chunks.map((c) => sentencesOf(c).map(tokenize));
  const all = sentenceTerms.flat();
  const sentenceDf = new Map<string, number>();
  for (const terms of all) for (const t of new Set(terms)) sentenceDf.set(t, (sentenceDf.get(t) ?? 0) + 1);
  const avgSentenceLength = all.length ? all.reduce((a, t) => a + t.length, 0) / all.length : 0;
  return { chunks: knowledge.chunks, terms, lengths, avgLength, df, sentenceTerms, sentenceDf, sentenceCount: all.length, avgSentenceLength };
}

export function loadKnowledge(file = KNOWLEDGE_FILE): Knowledge {
  if (!existsSync(file)) return { version: 1, units: [], chunks: [], skipped: [], redactions: 0 };
  return JSON.parse(readFileSync(file, 'utf8')) as Knowledge;
}

export interface Hit { chunk: KnowledgeChunk; score: number }

/** BM25 ranking. Only chunks that share at least one term with the query are returned. */
export function search(index: KnowledgeIndex, query: string, k = 3): Hit[] {
  const q = [...new Set(tokenize(query))];
  return index.chunks
    .map((chunk, i) => {
      let score = 0;
      for (const term of q) {
        const tf = index.terms[i].get(term);
        if (tf) score += bm25(tf, index.df.get(term)!, index.chunks.length, index.lengths[i], index.avgLength);
      }
      return { chunk, score };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export interface SentenceHit { chunk: KnowledgeChunk; sentence: string; score: number; matched: number; queryTerms: number }

/** Minimum BM25 score for a retrieval-only answer without an LLM to check relevance (#133). */
export const MIN_RETRIEVAL_SCORE = 1.8;

/**
 * Retrieval-only answers need two distinct query matches, or one for a single-term query.
 * The score floor still rejects weak matches. Additional wording does not penalize a relevant sentence.
 */
export function meetsRetrievalThreshold(hit: SentenceHit): boolean {
  return hit.queryTerms > 0 && hit.score >= MIN_RETRIEVAL_SCORE && hit.matched >= Math.min(2, hit.queryTerms);
}

/** Cleans missing spaces from extracted slide text and caps the excerpt length for retrieval answers. */
export function formatExcerpt(text: string, maxChars = 240): string {
  const spaced = text
    .replace(/\s+/g, ' ')
    .replace(/([a-záčďéěíňóřšťúůýž]{2,})([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/g, '$1 $2')
    .replace(/([.!?])([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/g, '$1 $2')
    .replace(/([:;])([A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž])/g, '$1 $2')
    .trim();
  if (spaced.length <= maxChars) return spaced;
  const cut = spaced.slice(0, maxChars - 1);
  const boundary = cut.lastIndexOf(' ');
  return `${(boundary > maxChars * 0.6 ? cut.slice(0, boundary) : cut).trimEnd()}…`;
}

/**
 * Single sentences ranked for a query, from the best `chunks` chunks. Each sentence gets its own BM25 score
 * (rare words count more, short sentences beat long ones with the same matches) plus a small share of its
 * chunk's score, so a sentence on the right slide wins a tie. `extra` are added search terms (e.g. synonyms
 * from the LLM): they count half, so they help find the material without outvoting the question.
 * Sentences without a query word, and headings, fragments and questions (isStatement), are left out.
 */
/**
 * Headings, bullet fragments, cross-references and questions do not answer anything, so they are never the chosen
 * sentence. A short line counts only when it is a full sentence with a full stop.
 */
function isStatement(sentence: string): boolean {
  const text = sentence.trim();
  const words = text.split(/\s+/).length;
  if (/[:?]$/.test(text) || words < 5) return false;
  return words >= 6 || text.endsWith('.');
}

export function rankSentences(index: KnowledgeIndex, query: string, extra = '', chunks = 5): SentenceHit[] {
  const querySet = new Set(tokenize(query));
  const weights = new Map<string, number>();
  for (const term of tokenize(extra)) weights.set(term, 0.5);
  for (const term of querySet) weights.set(term, 1);
  const hits = search(index, `${query} ${extra}`, chunks);
  if (!hits.length) return [];
  const top = hits[0].score;
  return hits.flatMap((hit) => {
    const i = index.chunks.indexOf(hit.chunk);
    return sentencesOf(hit.chunk).map((sentence, j) => {
      const terms = index.sentenceTerms[i][j];
      let score = 0;
      let matched = 0;
      if (!isStatement(sentence)) return { chunk: hit.chunk, sentence, score, matched, queryTerms: querySet.size };
      for (const [term, weight] of weights) {
        const tf = terms.filter((t) => t === term).length;
        if (tf) {
          score += weight * bm25(tf, index.sentenceDf.get(term)!, index.sentenceCount, terms.length, index.avgSentenceLength);
          if (querySet.has(term)) matched++;
        }
      }
      return { chunk: hit.chunk, sentence, score: score && score + 0.25 * (hit.score / top), matched, queryTerms: querySet.size };
    });
  })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score);
}
