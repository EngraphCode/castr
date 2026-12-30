/**
 * Which numbers, strings and counts a part says are taken. None of it looks inside a value.
 */

import { compare, isMultipleOf, isWhole, toDouble } from './exact.js';
import type {
  ArrayPart,
  Bound,
  Exact,
  NumberPart,
  ObjectPart,
  Pattern,
  StringPart,
} from './model.js';
import { nothingElse } from './nothing-else.js';
import { NUMBER_FORMATS } from './number-formats.js';
import { judgeOf } from './string-formats.js';
import type { NumberFormat } from './types/format.js';

export function matches(pattern: Pattern, text: string): boolean {
  const { dialect: _dialect, source, flags, ...left } = pattern;
  nothingElse(left);
  return new RegExp(source, flags.join('')).test(text);
}

type Range = NonNullable<ArrayPart['length'] & StringPart['length'] & ObjectPart['count']>;

/** How many there may be, whatever is counted. */
export function within(count: number, { least, most, ...left }: Range): boolean {
  nothingElse(left);
  const n = BigInt(count);
  return (least === undefined || n >= least) && (most === undefined || n <= most);
}

/** Whether a number is on the side of a bound that it must be, or on an inclusive one. */
function isWithinBound(given: Exact, bound: Bound | undefined, side: 'least' | 'most'): boolean {
  if (bound === undefined) {
    return true;
  }
  const { value, exclusive, ...left } = bound;
  nothingElse(left);
  const inside = side === 'least' ? compare(given, value) : compare(value, given);
  return inside > 0 || (inside === 0 && !exclusive);
}

/** Whether a number is one its format takes. Which a format does not say is not guessed. */
function isOfFormat({ name, ...left }: NumberFormat, given: Exact): boolean {
  nothingElse(left);
  const range = NUMBER_FORMATS[name];
  if (range === 'its values are not listed') {
    throw new Error(`no specification says which numbers the format ${name} takes`);
  }
  return range === 'takes every double' || number(range, given);
}

/** Whether a number is a multiple as near as doubles show, by the arithmetic Zod does. */
function isNearMultipleOf(given: Exact, step: Exact): boolean {
  const [value, divisor] = [toDouble(given), toDouble(step)];
  if (!value.ok || !divisor.ok) {
    throw new Error('a multiple is tested in doubles, and no double is this number');
  }
  const quotient = value.value / divisor.value;
  const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(quotient), 1);
  return Math.abs(quotient - Math.round(quotient)) < tolerance;
}

export function number(part: NumberPart, given: Exact): boolean {
  const { whole, least, most, multipleOf, nearMultipleOf, format, ...left } = part;
  nothingElse(left);
  return (
    (whole !== true || isWhole(given)) &&
    isWithinBound(given, least, 'least') &&
    isWithinBound(given, most, 'most') &&
    (multipleOf === undefined || isMultipleOf(given, multipleOf)) &&
    (nearMultipleOf === undefined || isNearMultipleOf(given, nearMultipleOf)) &&
    (format === undefined || isOfFormat(format, given))
  );
}

/** Whether Zod stops at a number that a part refuses: at one that is not whole, and no other. */
export function isStoppedBy({ whole, format }: NumberPart, given: Exact): boolean {
  const range = format && NUMBER_FORMATS[format.name];
  const isOfWholes = whole === true || (typeof range === 'object' && range.whole === true);
  return isOfWholes && !isWhole(given);
}

export function string(part: StringPart, value: string): boolean {
  const { length, patterns, format, ...left } = part;
  nothingElse(left);
  return (
    (length === undefined || within([...value].length, length)) &&
    (patterns ?? []).every((pattern) => matches(pattern, value)) &&
    (format === undefined || judgeOf(format)(value))
  );
}
