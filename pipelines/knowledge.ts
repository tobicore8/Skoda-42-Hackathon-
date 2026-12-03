// Turns the organizer files (pptx decks and docx narration scripts) into knowledge chunks.
// Pure functions: ingest.ts does the file I/O. See docs/DATA_NOTES.md for what the files contain.
//
// Privacy rules:
// - Only slide text (ppt/slides/slideN.xml) and document text (word/document.xml) are unpacked.
//   Metadata (authors, emails, revision history) and speaker notes are never read.
// - The challenge brief deck is skipped: it is not onboarding content and has slides with real people.
// - Emails, phone numbers and listed example names are masked in the text.
import { createHash } from 'node:crypto';
import { strFromU8, unzipSync } from 'fflate';

export interface KnowledgeChunk {
  id: string;          // stable, e.g. "vacation/slide-3" or "vacation/narration-3"
  unit: string;        // e.g. "vacation"
  kind: 'slide' | 'narration';
  label: string;       // shown as the source, e.g. "Vacation, slide 3"
  title: string;
  text: string;        // paragraphs joined with \n
  sentences: string[]; // candidates for the one-sentence rule (KICKOFF section 7)
}
export interface KnowledgeUnit { id: string; title: string; files: string[] }
export interface Knowledge {
  version: 1;
  units: KnowledgeUnit[];
  chunks: KnowledgeChunk[];
  skipped: { file: string; reason: string }[];
  redactions: number;
}
export interface SourceFile { name: string; data: Uint8Array }

/** Which unit a file belongs to, from its name. null = not an onboarding deck or script. */
export function unitOf(name: string): { unit: string; kind: 'deck' | 'script'; topic: string } | null {
  const match = name.match(/^(Onboarding|Commentary) - (.+?)(?: \(\d+\))?\.(pptx|docx)$/i);
  if (!match) return null;
  const [, prefix, topic, ext] = match;
  const kind = prefix.toLowerCase() === 'onboarding' && ext.toLowerCase() === 'pptx' ? 'deck'
    : prefix.toLowerCase() === 'commentary' && ext.toLowerCase() === 'docx' ? 'script' : null;
  if (!kind) return null;
  const unit = topic.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { unit, kind, topic };
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /\+?\d[\d ()-]{7,}\d/g;

/** Masks emails, phone numbers (9+ digits) and the given example names. */
export function redact(text: string, words: string[]): { text: string; count: number } {
  let count = 0;
  let out = text.replace(EMAIL, () => { count++; return '[email]'; });
  out = out.replace(PHONE, (m) => (m.replace(/\D/g, '').length >= 9 ? (count++, '[phone]') : m));
  for (const word of words) {
    out = out.replace(new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g'), () => { count++; return '[name]'; });
  }
  return { text: out, count };
}

/** Sentences of at least three words. Lines without a full stop (bullets) count as one sentence. */
export function splitSentences(text: string): string[] {
  return text.split('\n')
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 3);
}

const decode = (s: string) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const clean = (s: string) => decode(s).replace(/\s+/g, ' ').trim();

/** Paragraph texts of a DrawingML (a:) or WordprocessingML (w:) document. */
function paragraphs(xml: string, ns: 'a' | 'w'): string[] {
  const para = new RegExp(`<${ns}:p[ >][\\s\\S]*?</${ns}:p>`, 'g');
  const run = new RegExp(`<${ns}:t(?: [^>]*)?>([^<]*)</${ns}:t>|<${ns}:(?:br|tab)\\b[^>]*/>`, 'g');
  return (xml.match(para) ?? [])
    .map((p) => clean([...p.matchAll(run)].map((m) => m[1] ?? ' ').join('')))
    .filter(Boolean);
}

type RawChunk = Omit<KnowledgeChunk, 'label' | 'sentences'> & { n: number };

function readDeck(data: Uint8Array, unit: string): RawChunk[] {
  const files = unzipSync(data, { filter: (f) => /^ppt\/slides\/slide\d+\.xml$/.test(f.name) });
  return Object.entries(files)
    .map(([name, bytes]) => ({ n: Number(name.match(/(\d+)\.xml$/)![1]), xml: strFromU8(bytes) }))
    .sort((a, b) => a.n - b.n)
    .flatMap(({ n, xml }) => {
      // Drop the footer ("Onboarding – <topic>") and the page number.
      const [title, ...body] = paragraphs(xml, 'a').filter((p) => !/^\d+$/.test(p) && !/^Onboarding\s*[–-]/.test(p));
      return title && body.length ? [{ id: `${unit}/slide-${n}`, unit, kind: 'slide' as const, title, text: body.join('\n'), n }] : [];
    });
}

function readScript(data: Uint8Array, unit: string): { title?: string; chunks: RawChunk[] } {
  const files = unzipSync(data, { filter: (f) => f.name === 'word/document.xml' });
  const doc = files['word/document.xml'];
  if (!doc) throw new Error('no word/document.xml');
  const paras = paragraphs(strFromU8(doc), 'w');
  const chunks: RawChunk[] = [];
  // Everything before the first "Slide N:" heading is the title and a metadata table: skipped.
  for (const p of paras) {
    const heading = p.match(/^Slide\s+(\d+)\s*:\s*(.+?)\s*(?:\|.*)?$/);
    if (heading) {
      const n = Number(heading[1]);
      chunks.push({ id: `${unit}/narration-${n}`, unit, kind: 'narration', title: heading[2], text: '', n });
    } else if (chunks.length) {
      const last = chunks[chunks.length - 1];
      last.text = last.text ? `${last.text}\n${p}` : p;
    }
  }
  return { title: paras[0], chunks: chunks.filter((c) => c.text) };
}

const sha = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildKnowledge(files: SourceFile[], options: { redactWords?: string[] } = {}): Knowledge {
  const words = options.redactWords ?? [];
  const skipped: Knowledge['skipped'] = [];
  // Prefer "name.pptx" over "name (1).pptx": shortest name first, then alphabetical.
  const ordered = [...files].sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name));
  const seen = new Map<string, string>();
  const units = new Map<string, { title?: string; topic: string; files: string[]; chunks: RawChunk[] }>();

  for (const file of ordered) {
    const info = unitOf(file.name);
    if (!info) {
      const media = /\.(mp4|mp3|m4a|mov|wav)$/i.test(file.name);
      skipped.push({ file: file.name, reason: media ? 'media without a transcript' : 'not an onboarding deck or script (the challenge brief is skipped on purpose)' });
      continue;
    }
    const hash = sha(file.data);
    if (seen.has(hash)) {
      skipped.push({ file: file.name, reason: `duplicate of ${seen.get(hash)}` });
      continue;
    }
    seen.set(hash, file.name);
    const entry = units.get(info.unit) ?? { topic: info.topic, files: [], chunks: [] };
    try {
      if (info.kind === 'deck') {
        entry.chunks.push(...readDeck(file.data, info.unit));
      } else {
        const script = readScript(file.data, info.unit);
        entry.title = script.title;
        entry.chunks.push(...script.chunks);
      }
    } catch (error) {
      skipped.push({ file: file.name, reason: `could not read: ${(error as Error).message}` });
      continue;
    }
    entry.files.push(file.name);
    units.set(info.unit, entry);
  }

  let redactions = 0;
  const scrub = (s: string) => { const r = redact(s, words); redactions += r.count; return r.text; };
  const kindOrder = { slide: 0, narration: 1 };
  const unitList = [...units.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, u]) => ({ ...u, id, title: scrub(u.title ?? capitalize(u.topic)) }));

  return {
    version: 1,
    units: unitList.map((u) => ({ id: u.id, title: u.title, files: [...u.files].sort() })),
    chunks: unitList.flatMap((u) => {
      const unitTitle = u.title;
      return [...u.chunks]
        .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.n - b.n)
        .map(({ n, ...c }) => {
          const text = scrub(c.text);
          return {
            ...c,
            label: c.kind === 'slide' ? `${unitTitle}, slide ${n}` : `${unitTitle}, narration for slide ${n}`,
            title: scrub(c.title),
            text,
            sentences: splitSentences(text),
          };
        });
    }),
    skipped: skipped.sort((a, b) => a.file.localeCompare(b.file)),
    redactions,
  };
}
