/**
 * The numbers each number format takes, exactly, where its specification says which.
 */

import { exact } from './exact.js';
import type { Bound, NumberPart } from './model.js';
import type { NumberFormat } from './types/format.js';

/** What a format says in the model's other terms. */
export type Range = Required<Pick<NumberPart, 'least' | 'most'>> &
  Pick<NumberPart, 'whole' | 'multipleOf'>;

function to(coefficient: bigint, exponent = 0n): Bound {
  return { value: exact(coefficient, exponent), exclusive: false };
}

function wholes(least: bigint, most: bigint): Range {
  return { whole: true, least: to(least), most: to(most) };
}

/** The whole numbers of so many bits, one of them the sign. */
function signed(bits: bigint): Range {
  return wholes(-(2n ** (bits - 1n)), 2n ** (bits - 1n) - 1n);
}

function unsigned(bits: bigint): Range {
  return wholes(0n, 2n ** bits - 1n);
}

/**
 * The range of each format by OpenAPI's registry, or why it gives none. A name says no more
 * than its range does, so what a format says already need not be said beside it.
 */
export const NUMBER_FORMATS: Readonly<
  Record<NumberFormat['name'], Range | 'takes every double' | 'its values are not listed'>
> = {
  // The registry names a representation and not which decimals it holds.
  decimal128: 'its values are not listed',
  float: 'its values are not listed',
  double: 'takes every double',
  'double-int': wholes(-(2n ** 53n) + 1n, 2n ** 53n - 1n),
  int8: signed(8n),
  int16: signed(16n),
  int32: signed(32n),
  int64: signed(64n),
  uint8: unsigned(8n),
  uint16: unsigned(16n),
  uint32: unsigned(32n),
  uint64: unsigned(64n),
  'sf-integer': wholes(-(10n ** 15n) + 1n, 10n ** 15n - 1n),
  // At most twelve digits before the point and three after it.
  'sf-decimal': {
    multipleOf: exact(1n, -3n),
    least: to(-(10n ** 15n) + 1n, -3n),
    most: to(10n ** 15n - 1n, -3n),
  },
  // Seconds since 1970, with no word on fractions or on times before it.
  unixtime: 'its values are not listed',
};
