import { describe, expect, it } from 'vitest';
import cs from './locales/cs.json';
import en from './locales/en.json';
import { pick, translate } from './i18n';

describe('locales', () => {
  it('has the same keys in EN and CS', () => {
    expect(Object.keys(cs).sort()).toEqual(Object.keys(en).sort());
  });

  it('keeps the phrase required by AGENTS.md in the login footer in both languages', () => {
    expect(en['login.footer']).toBe('the rubber duck has approved this message');
    expect(cs['login.footer']).toBe('the rubber duck has approved this message');
  });
});
