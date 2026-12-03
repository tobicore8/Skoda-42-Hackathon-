import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildKnowledge, redact, splitSentences, unitOf } from './knowledge';

// Tiny synthetic Office files. Real files from data/raw/ are never used in tests.
const xml = (s: string) => strToU8(`<?xml version="1.0"?>${s}`);
const aPara = (...runs: string[]) => `<a:p>${runs.map((r) => `<a:r><a:t>${r}</a:t></a:r>`).join('')}</a:p>`;
const slide = (...paras: string[]) => xml(`<p:sld><p:cSld><p:spTree>${paras.join('')}</p:spTree></p:cSld></p:sld>`);
const wPara = (text: string) => `<w:p><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;

function deck(topic: string, slides: string[][]) {
  const files: Record<string, Uint8Array> = {
    'docProps/core.xml': xml('<cp:coreProperties><dc:creator>Jane Author</dc:creator><cp:lastModifiedBy>jane.author@example.com</cp:lastModifiedBy></cp:coreProperties>'),
    'ppt/authors.xml': xml('<p188:authorLst><p188:author name="Jane Author" userId="jane.author@example.com"/></p188:authorLst>'),
    'ppt/notesSlides/notesSlide1.xml': xml(`<p:notes>${aPara('Speaker note that must not be read')}</p:notes>`),
  };
  slides.forEach((paras, i) => {
    files[`ppt/slides/slide${i + 1}.xml`] = slide(aPara(`Onboarding – ${topic}`), aPara(String(i + 1)), ...paras.map((p) => aPara(p)));
  });
  return zipSync(files);
}

function script(title: string, sections: [string, string[]][]) {
  const body = [
    wPara(title), wPara('Target group'), wPara('Duration'), wPara('New direct supervisors'), wPara('About 2 minutes'),
    ...sections.flatMap(([heading, paras]) => [wPara(heading), ...paras.map(wPara)]),
  ].join('');
  return zipSync({
    'word/document.xml': xml(`<w:document><w:body>${body}</w:body></w:document>`),
    'docProps/core.xml': xml('<cp:coreProperties><dc:creator>Jane Author</dc:creator></cp:coreProperties>'),
  });
}

const vacationDeck = deck('Vacation', [
  ['Vacation'],
  ['Why rest matters', 'Plan the year early. Agree on it as a team.', 'Ask Peter in the example &amp; check the rules'],
]);
const vacationScript = script('Vacation', [
  ['Slide 1: Vacation   |   0:00–0:12', ['Rest keeps a team healthy.']],
  ['Slide 2: Why vacation is important   |   0:12–0:34', ['Plan time off in January. Contact hr.team@example.com or +420 123 456 789 for help.']],
]);

const build = (files: Record<string, Uint8Array>) =>
  buildKnowledge(Object.entries(files).map(([name, data]) => ({ name, data })), { redactWords: ['Peter'] });

describe('unitOf', () => {
  it('maps deck and script names to one unit id', () => {
    expect(unitOf('Onboarding - vacation.pptx')).toEqual({ unit: 'vacation', kind: 'deck', topic: 'vacation' });
    expect(unitOf("Commentary - manager's summer restart.docx")).toEqual({ unit: 'managers-summer-restart', kind: 'script', topic: "manager's summer restart" });
    expect(unitOf('Hackathon_New leader onboarding_Intro.pptx')).toBeNull();
    expect(unitOf('Onboarding Dovolen EN (3).mp4')).toBeNull();
  });
});

describe('redact', () => {
  it('masks emails, phone numbers and listed example names', () => {
    expect(redact('Write to a.b@example.com or call +420 123 456 789, says Peter.', ['Peter']))
      .toEqual({ text: 'Write to [email] or call [phone], says [name].', count: 3 });
  });

  it('leaves years, times and slide numbers alone', () => {
    expect(redact('In 2026, from 0:12 to 0:34, slide 3.', []).count).toBe(0);
  });
});

describe('splitSentences', () => {
  it('splits on sentence ends and drops fragments under three words', () => {
    expect(splitSentences('Plan the year early. Agree on it as a team. Ok.')).toEqual(['Plan the year early.', 'Agree on it as a team.']);
  });
});

describe('buildKnowledge', () => {
  const k = build({ 'Onboarding - vacation.pptx': vacationDeck, 'Commentary - vacation.docx': vacationScript });

  it('makes one chunk per content slide with a stable id and label, without footer or page number', () => {
    const c = k.chunks.find((x) => x.id === 'vacation/slide-2')!;
    expect(c).toMatchObject({ unit: 'vacation', kind: 'slide', label: 'Vacation, slide 2', title: 'Why rest matters' });
    expect(c.text).not.toContain('Onboarding –');
    expect(c.text.split('\n')[0]).toBe('Plan the year early. Agree on it as a team.');
  });

  it('skips title-only slides', () => {
    expect(k.chunks.find((x) => x.id === 'vacation/slide-1')).toBeUndefined();
  });

  it('makes one narration chunk per "Slide N" section and skips the table before it', () => {
    const c = k.chunks.find((x) => x.id === 'vacation/narration-2')!;
    expect(c).toMatchObject({ kind: 'narration', label: 'Vacation, narration for slide 2', title: 'Why vacation is important' });
    expect(JSON.stringify(k)).not.toContain('Target group');
  });

  it('decodes XML entities and redacts personal data in body text', () => {
    const all = JSON.stringify(k);
    expect(all).toContain('[name] in the example & check');
    expect(all).not.toMatch(/Peter|hr\.team@|123 456/);
    expect(k.redactions).toBe(3);
  });

  it('never reads metadata or speaker notes', () => {
    const all = JSON.stringify(k);
    expect(all).not.toMatch(/Jane|jane\.author|Speaker note/);
  });

  it('lists sentences per chunk for the one-sentence rule', () => {
    expect(k.chunks.find((x) => x.id === 'vacation/narration-2')!.sentences)
      .toEqual(['Plan time off in January.', 'Contact [email] or [phone] for help.']);
  });

  it('describes each unit with its title and source files', () => {
    expect(k.units).toEqual([{ id: 'vacation', title: 'Vacation', files: ['Commentary - vacation.docx', 'Onboarding - vacation.pptx'] }]);
  });

  it('skips the brief deck, media and duplicates, and says why', () => {
    const r = build({
      'Hackathon_Intro.pptx': vacationDeck,
      'clip.mp4': strToU8('not a video'),
      'Onboarding - vacation.pptx': vacationDeck,
      'Onboarding - vacation (1).pptx': vacationDeck,
    });
    expect(r.skipped.map((s) => s.file).sort()).toEqual(['Hackathon_Intro.pptx', 'Onboarding - vacation (1).pptx', 'clip.mp4']);
    expect(r.chunks.every((c) => c.unit === 'vacation')).toBe(true);
  });

  it('reports a broken file instead of failing the whole run', () => {
    const r = build({ 'Onboarding - broken.pptx': strToU8('not a zip'), 'Onboarding - vacation.pptx': vacationDeck });
    expect(r.skipped).toEqual([{ file: 'Onboarding - broken.pptx', reason: expect.stringContaining('could not read') }]);
    expect(r.chunks.length).toBeGreaterThan(0);
  });

  it('is deterministic: the same input gives the same output', () => {
    const again = build({ 'Commentary - vacation.docx': vacationScript, 'Onboarding - vacation.pptx': vacationDeck });
    expect(JSON.stringify(again)).toBe(JSON.stringify(k));
  });

  it('handles an empty input', () => {
    expect(build({})).toEqual({ version: 1, units: [], chunks: [], skipped: [], redactions: 0 });
  });
});
