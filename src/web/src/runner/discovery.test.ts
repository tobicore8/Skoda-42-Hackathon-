import { describe, expect, it } from 'vitest';
import { isAccepted, normalize } from './discovery';

describe('discovery answer check', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(normalize('  Škoda   SPACE ')).toBe('skoda space');
    expect(isAccepted('škoda space', ['Skoda Space'])).toBe(true);
  });

  it('accepts an answer that contains a keyword', () => {
    expect(isAccepted('I think it is Skoda Space.', ['Škoda Space'])).toBe(true);
  });

  it('rejects wrong and empty answers', () => {
    expect(isAccepted('SharePoint', ['Škoda Space'])).toBe(false);
    expect(isAccepted('   ', ['Škoda Space'])).toBe(false);
  });
});
