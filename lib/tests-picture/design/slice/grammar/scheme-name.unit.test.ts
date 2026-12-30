import { describe, expect, it } from 'vitest';

import { schemeName } from './scheme-name.js';

describe('the name of an HTTP authentication scheme', () => {
  it.each([
    ['Bearer', 'bearer'],
    ['bearer', 'bearer'],
    ['SCRAM-SHA-256', 'scram-sha-256'],
    // U+212A is no letter of a token, though the language's lower case of it is `k`.
    ['\u212aZ[', '\u212az['],
    ['', ''],
  ])('%s has the one form %s', (text, name) => {
    expect(schemeName(text)).toBe(name);
  });
});
