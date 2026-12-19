/**
 * The grammar of a decimal number, that of JSON (RFC 8259, section 6), and its reverse.
 *
 * A double is a decimal too: the shortest that reads back as it. The language prints and
 * reads that one, and both are done here, so that no other file turns a number into text.
 */

import type { Exact } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import type { Result } from '../read/source.js';

import { Cursor } from './cursor.js';
import type { Digits } from './cursor.js';

/** The digits a number's text starts with: a first 0 stands alone. */
function wholeDigits(cursor: Cursor): Digits {
  return cursor.take('0') === undefined ? cursor.digits() : { count: 1, value: 0n };
}

/** The power of ten after `e`. No digits after it is a fault, which `count` shows. */
function powerDigits(cursor: Cursor): Digits {
  if (cursor.take('e', 'E') === undefined) {
    return { count: 1, value: 0n };
  }
  const negative = cursor.take('+', '-') === '-';
  const { count, value } = cursor.digits();
  return { count, value: negative ? -value : value };
}

/** Where a text stops being a number. */
export interface DecimalFault {
  readonly at: number;
  readonly why: string;
}

/**
 * The number a text is, by the grammar of a JSON number. Nothing goes through a double.
 * YAML writes numbers in more ways; those are refused.
 */
export function readDecimal(text: string): Result<Exact, DecimalFault> {
  const cursor = new Cursor(text);
  const fault = (why: string): Result<Exact, DecimalFault> => ({
    ok: false,
    error: { at: cursor.at, why },
  });
  const negative = cursor.take('-') !== undefined;
  const whole = wholeDigits(cursor);
  if (whole.count === 0) {
    return fault('a number starts with a digit');
  }
  const pointed = cursor.take('.') !== undefined;
  const all = pointed ? cursor.digits(whole.value) : { count: 0, value: whole.value };
  if (pointed && all.count === 0) {
    return fault('a digit follows the point');
  }
  const power = powerDigits(cursor);
  if (power.count === 0) {
    return fault('an exponent has a digit');
  }
  if (!cursor.ended) {
    return fault('the number ends before the text does');
  }
  const coefficient = negative ? -all.value : all.value;
  return { ok: true, value: { coefficient, exponent: power.value - BigInt(all.count) } };
}

/** A number as text. It reads as the same coefficient and the same power of ten. */
export function printDecimal({ coefficient, exponent, ...left }: Exact): string {
  nothingElse(left);
  return `${String(coefficient)}e${String(exponent)}`;
}

/**
 * The shortest decimal that reads back as a double.
 *
 * @throws RangeError when the double is not finite
 */
export function decimalOfDouble(value: number): Exact {
  const read = readDecimal(value.toExponential());
  if (!read.ok) {
    throw new RangeError('not a finite number', { cause: value });
  }
  return read.value;
}

/** The double nearest a number. The language's own reading of a decimal rounds it once. */
export function doubleOfDecimal(value: Exact): number {
  return Number(printDecimal(value));
}
