import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Markdown, parseBlocks } from './markdown';

describe('markdown', () => {
  it('parses headings, paragraphs and lists', () => {
    expect(parseBlocks('# Title\n\nOne\ntwo\n\n- a\n- b\n\n1. x')).toEqual([
      { kind: 'heading', level: 2, text: 'Title' },
      { kind: 'paragraph', text: 'One two' },
      { kind: 'list', ordered: false, items: ['a', 'b'] },
      { kind: 'list', ordered: true, items: ['x'] },
    ]);
  });

  it('renders bold, italic and safe links', () => {
    const html = renderToStaticMarkup(createElement(Markdown, { source: '**b** *i* [ok](https://example.com)' }));
    expect(html).toContain('<strong>b</strong>');
    expect(html).toContain('<em>i</em>');
    expect(html).toContain('href="https://example.com"');
  });

  it('never turns scripts or javascript: links into markup', () => {
    const html = renderToStaticMarkup(createElement(Markdown, { source: '<script>x</script> [bad](javascript:alert(1))' }));
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('href="javascript');
  });
});
