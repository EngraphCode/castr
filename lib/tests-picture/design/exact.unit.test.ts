import { describe, expect, it } from 'vitest';

import { exact, exactOfDouble, exactOfText, jsonOf, toDouble } from './exact.js';

describe('the text of a JSON number', () => {
  it.each([
    ['0', 0n, 0n],
    ['-0', 0n, 0n],
    ['0.000', 0n, 0n],
    ['7', 7n, 0n],
    ['-12', -12n, 0n],
    ['1200', 12n, 2n],
    ['1.50', 15n, -1n],
    ['0.2413793', 2413793n, -7n],
    ['1e3', 1n, 3n],
    ['1E+3', 1n, 3n],
    ['-2.50e-3', -25n, -4n],
    ['1e007', 1n, 7n],
    ['12345678901234567890', 1234567890123456789n, 1n],
    ['0.1000000000000000000001', 1000000000000000000001n, -22n],
    ['1e999999999999', 1n, 999999999999n],
  ])('is read exactly: %s', (text, coefficient, exponent) => {
    expect(exactOfText(text)).toEqual({ ok: true, value: { coefficient, exponent } });
  });

  it.each([
    ['', 0],
    ['-', 1],
    ['+1', 0],
    ['.5', 0],
    ['01', 1],
    ['1.', 2],
    ['1.e3', 2],
    ['1e', 2],
    ['1e+', 3],
    ['1 ', 1],
    ['1.2.3', 3],
    ['0x1F', 1],
    ['.inf', 0],
    ['\u0661', 0],
  ])('is refused where it stops being one: %j at %i', (text, at) => {
    expect(exactOfText(text)).toMatchObject({ ok: false, error: { at } });
  });
});

describe('a double for an exact number', () => {
  it.each([
    0, 1, -2.5, 0.1, 0.2413793, 1e21, 1e-7, 1.7976931348623157e308, 5e-324, 2.2250738585072014e-308,
    123456789012345.67,
  ])('is given where its shortest decimal is the number: %d', (value) => {
    expect(toDouble(exactOfDouble(value))).toEqual({ ok: true, value });
  });

  it.each([
    ['12345678901234567890', 12345678901234567000],
    ['9007199254740993', 9007199254740992],
    ['0.1000000000000000000001', 0.1],
    ['1e999', Infinity],
    ['-1e999999999999', -Infinity],
    ['1e-999999999999', 0],
  ])('is refused, with the nearest, for %s', (text, nearest) => {
    const read = exactOfText(text);
    if (!read.ok) {
      throw new Error('the number was not read');
    }
    expect(toDouble(read.value)).toEqual({ ok: false, error: { nearest } });
  });

  it('is the one a stated number is held as', () => {
    for (const value of [5e-324, 1.7976931348623157e308, 123456789012345.67, 1e23]) {
      expect(jsonOf({ kind: 'number', value: exactOfDouble(value) })).toBe(value);
    }
    expect(jsonOf({ kind: 'number', value: exact(15n, -1n) })).toBe(1.5);
  });
});
