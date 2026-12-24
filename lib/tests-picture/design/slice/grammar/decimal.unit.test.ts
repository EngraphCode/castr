import { describe, expect, it } from 'vitest';

import { decimalOfDouble, doubleOfDecimal, printDecimal, readDecimal } from './decimal.js';

describe('a printed decimal', () => {
  it.each([
    [0n, 0n, '0e0'],
    [-25n, -4n, '-25e-4'],
    [1200n, 3n, '1200e3'],
    [12345678901234567890n, 999999999999n, '12345678901234567890e999999999999'],
  ])('%d and the power %d reads as what it was printed from', (coefficient, exponent, text) => {
    expect(printDecimal({ coefficient, exponent })).toBe(text);
    expect(readDecimal(text)).toEqual({ ok: true, value: { coefficient, exponent } });
  });
});

describe('a double', () => {
  it.each([0, 1, -2.5, 0.1, 1e21, 1e-7, 123456789012345.67, 1.7976931348623157e308, 5e-324])(
    '%d comes back from its shortest decimal',
    (value) => {
      expect(doubleOfDecimal(decimalOfDouble(value))).toBe(value);
    },
  );

  it.each([Infinity, -Infinity, NaN])('that is not finite has no decimal: %d', (value) => {
    expect(() => decimalOfDouble(value)).toThrow(RangeError);
  });
});
