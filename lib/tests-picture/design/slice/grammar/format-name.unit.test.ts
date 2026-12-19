import { describe, expect, it } from 'vitest';

import { decidesOfNumber, decidesOfString } from './format-name.js';

describe('the name of a format', () => {
  it.each([
    ['date', true, false],
    ['int32', false, true],
    // The registry gives it for a string and for a number.
    ['int64', true, true],
    // Zod's alone, which no schema that is text means by it.
    ['cuid', false, false],
    ['password', false, false],
    ['toString', false, false],
  ])('%s decides of a string: %s, of a number: %s', (name, ofString, ofNumber) => {
    expect([decidesOfString(name), decidesOfNumber(name)]).toEqual([ofString, ofNumber]);
  });
});
