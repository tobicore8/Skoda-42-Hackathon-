import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { missionChapter } from './pack';
import { ScenarioPlayer } from './ScenarioPlayer';

const render = (locale: 'en' | 'cs') =>
  renderToStaticMarkup(createElement(ScenarioPlayer, { pack: 'boot-wasser', role: 'meister', chapter: 'chapter-1', locale, onFinish: () => {} }));

describe('ScenarioPlayer', () => {
  it('opens on the first scenario of the part with its options and the boat', () => {
    const first = missionChapter('meister', 'chapter-1', 'en').scenarios[0];
    const html = render('en');
    expect(html).toContain('Scenario 1 of 3');
    for (const option of first.options) expect(html).toContain(option.label.replace(/'/g, '&#x27;').replace(/"/g, '&quot;'));
    expect(html).toContain('role="img"');
  });

  it('speaks Czech', () => {
    expect(render('cs')).toContain('Scénář 1 z 3');
  });
});
