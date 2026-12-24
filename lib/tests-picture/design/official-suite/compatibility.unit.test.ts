import { describe, expect, it } from 'vitest';

import { isFor } from './compatibility.js';

describe('which releases an official test is for', () => {
  it.each([
    [undefined, true],
    ['2019', true],
    ['2020', true],
    ['9999', false],
    ['<=2019', false],
    ['<=2020', true],
    ['=2019', false],
    ['=2020', true],
    ['3,<=2019', false],
    ['<=3,7', true],
    ['=3,7', true],
    ['4,<=6,9999', false],
  ])('%s is for Draft 2020-12: %s', (compatibility, expected) => {
    expect(isFor(2020n, compatibility)).toBe(expected);
  });

  it.each(['', 'draft', '3,', '2019;2020'])('%j is refused', (compatibility) => {
    expect(() => isFor(2020n, compatibility)).toThrow(/does not say/u);
  });
});
