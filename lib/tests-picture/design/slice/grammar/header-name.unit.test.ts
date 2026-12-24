import { describe, expect, it } from 'vitest';

import { isSameHeader } from './header-name.js';

describe('two header names', () => {
  it.each([
    ['Content-Type', 'content-type'],
    ['X-RATE_LIMIT~1', 'x-rate_limit~1'],
    ['ÅZ', 'Åz'],
    ['', ''],
  ])('are one where only the case of their letters differs: %s and %s', (one, other) => {
    expect([isSameHeader(one, other), isSameHeader(other, one)]).toEqual([true, true]);
  });

  it.each([
    ['accept', 'accepts'],
    ['a-b', 'a_b'],
    ['a[', 'a{'],
    ['a@', 'a`'],
    // U+212A is no letter of a header, though the language's lower case of it is `k`.
    ['\u212a', 'k'],
    ['Å', 'å'],
  ])('are two otherwise: %s and %s', (one, other) => {
    expect([isSameHeader(one, other), isSameHeader(other, one)]).toEqual([false, false]);
  });
});
