// Small markdown subset for article bodies: headings, paragraphs, bullet and numbered lists, bold, italic, links.
// Built as React elements, never as raw HTML, so content cannot inject markup.
import { Fragment, type ReactNode } from 'react';

export type Block =
  | { kind: 'heading'; level: 2 | 3 | 4; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] };

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    const item = /^([-*]|\d+\.)\s+(.*)$/.exec(line);
    if (!line) flush();
    else if (heading) {
      flush();
      // The mission title is already an h2, so # becomes h2 and deeper levels follow.
      blocks.push({ kind: 'heading', level: Math.max(2, heading[1].length) as 2 | 3 | 4, text: heading[2] });
    } else if (item) {
      flush();
      const ordered = /\d/.test(item[1]);
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'list' && last.ordered === ordered) last.items.push(item[2]);
      else blocks.push({ kind: 'list', ordered, items: [item[2]] });
    } else paragraph.push(line);
  }
  flush();
  return blocks;
}

const INLINE = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_LINK = /^(https?:\/\/|\/|#|mailto:)/i;

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={key++}>{m[1]}</strong>);
    else if (m[2] !== undefined) out.push(<em key={key++}>{m[2]}</em>);
    else if (SAFE_LINK.test(m[4])) out.push(<a key={key++} href={m[4]} target="_blank" rel="noreferrer">{m[3]}</a>);
    else out.push(m[0]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  return (
    <>
      {parseBlocks(source).map((b, i) => {
        if (b.kind === 'heading') {
          const Tag = `h${b.level}` as 'h2' | 'h3' | 'h4';
          return <Tag key={i}>{renderInline(b.text)}</Tag>;
        }
        if (b.kind === 'paragraph') return <p key={i}>{renderInline(b.text)}</p>;
        const List = b.ordered ? 'ol' : 'ul';
        return (
          <List key={i}>
            {b.items.map((item, j) => <li key={j}><Fragment>{renderInline(item)}</Fragment></li>)}
          </List>
        );
      })}
    </>
  );
}
