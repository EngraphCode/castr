import { describe, expect, it } from 'vitest';

import {
  compare,
  constantOf,
  exact,
  exactOfDouble,
  exactOfText,
  isConstant,
  isMultipleOf,
  isWhole,
  jsonOf,
  toDouble,
} from './exact.js';
import type { Exact } from './model.js';

function numberOf(text: string): Exact {
  const read = exactOfText(text);
  if (!read.ok) {
    throw new Error('the number was not read');
  }
  return read.value;
}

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
    expect(toDouble(numberOf(text))).toEqual({ ok: false, error: { nearest } });
  });

  it.each([
    ['-9223372036854775808', -(2 ** 63)],
    ['9223372036854776000', 2 ** 63],
    ['0.1000000000000000055511151231257827021181583404541015625', 0.1],
    ['36893488147419103232', 2 ** 65],
  ])(
    'is given where the number is the double itself, or its shortest decimal: %s',
    (text, value) => {
      expect(toDouble(numberOf(text))).toEqual({ ok: true, value });
      expect(isConstant({ kind: 'number', value: numberOf(text) }, value)).toBe(true);
    },
  );
});

describe('the JSON value a stated value is', () => {
  it.each([
    [[5e-324, 1.7976931348623157e308, 123456789012345.67, 1e23]],
    [{ a: [null, true, 'x', { __proto__: 1 }], b: -2.5 }],
  ])('is the value it was made from: %j', (value) => {
    expect(jsonOf(constantOf(value))).toEqual({ ok: true, value });
  });

  it.each(['9007199254740993', '1e400'])('is none where it holds %s, however deep', (text) => {
    const value = numberOf(text);
    const number = { kind: 'number', value } as const;
    const nearest = Number(text);
    const deep = {
      kind: 'object',
      members: new Map([['a', { kind: 'array', items: [{ kind: 'null' }, number] } as const]]),
    } as const;
    expect(jsonOf(number)).toEqual({ ok: false, error: { value, nearest } });
    expect(jsonOf(deep)).toEqual({ ok: false, error: { value, nearest } });
  });
});

describe('a number in another form than its own', () => {
  const ten = { coefficient: 100n, exponent: -1n };

  it('is the same number to all that ask', () => {
    expect(toDouble(ten)).toEqual({ ok: true, value: 10 });
    expect(isWhole(ten)).toBe(true);
    expect(isMultipleOf(exact(10n), { coefficient: 50n, exponent: -1n })).toBe(true);
    expect(isMultipleOf(ten, exact(5n))).toBe(true);
  });
});

describe('two exact numbers', () => {
  it.each([
    ['1', '2', -1],
    ['0.5', '0.25', 1],
    ['10', '1e1', 0],
    ['-3', '2', -1],
    ['-3', '-20', 1],
    ['0', '-1', 1],
    ['0', '0.001', -1],
    ['99', '1e2', -1],
    ['123', '1.2e2', 1],
    ['-123', '-1.2e2', -1],
    ['1e1000000000', '1', 1],
    ['-1e1000000000', '1', -1],
    ['1e-1000000000', '1', -1],
    ['1e1000000000', '1e-1000000000', 1],
  ])('are in order: %s and %s', (a, b, order) => {
    expect(compare(numberOf(a), numberOf(b))).toBe(order);
    expect(compare(numberOf(b), numberOf(a))).toBe(order === 0 ? 0 : -order);
  });

  it.each([
    ['7.5', '2.5', true],
    ['7.5', '2', false],
    ['1', '0.1', true],
    ['0.15', '0.1', false],
    ['1200', '7', false],
    ['1400', '7', true],
    ['-9', '3', true],
    ['9', '-3', true],
    ['0', '3', true],
    ['3', '0', false],
    ['1e1000000000', '1', true],
    ['1e1000000000', '3', false],
    ['3', '1e-1000000000', true],
    ['1e-1000000000', '3', false],
  ])('say whether one is a multiple of the other: %s of %s', (value, step, whether) => {
    expect(isMultipleOf(numberOf(value), numberOf(step))).toBe(whether);
  });
});
