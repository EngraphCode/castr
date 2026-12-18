/**
 * Exact numbers and stated values, for the prototype of the model.
 */

import type { JsonValue } from '../refusals/judge.js';

import type { Constant, Exact } from './model.js';
import type { Result } from './slice/read/source.js';

function canonical(coefficient: bigint, exponent: bigint): Exact {
  if (coefficient === 0n) {
    return { coefficient: 0n, exponent: 0n };
  }
  let c = coefficient;
  let e = exponent;
  while (c % 10n === 0n) {
    c /= 10n;
    e += 1n;
  }
  return { coefficient: c, exponent: e };
}

/** An exact number from its coefficient and its power of ten. */
export function exact(coefficient: bigint, exponent = 0n): Exact {
  return canonical(coefficient, exponent);
}

/**
 * The exact number a JavaScript number stands for here: the shortest decimal that reads
 * back as the same number, which is what a JSON document that parsed to it wrote, or is
 * indistinguishable from it once parsed.
 */
export function exactOfDouble(value: number): Exact {
  const [digits = '0', power = '0'] = value.toExponential().split('e');
  const [whole = '0', fraction = ''] = digits.split('.');
  return canonical(BigInt(`${whole}${fraction}`), BigInt(power) - BigInt(fraction.length));
}

/** A run of decimal digits: how many, and the number they make. */
interface Digits {
  readonly count: number;
  readonly value: bigint;
}

const DIGIT_ZERO = 48;

/** A place in a text that moves on one character at a time. */
class Cursor {
  readonly #text: string;
  #at = 0;

  constructor(text: string) {
    this.#text = text;
  }

  get at(): number {
    return this.#at;
  }

  get ended(): boolean {
    return this.#at === this.#text.length;
  }

  /** Moves past the next character where it is one of these, and says which it was. */
  take(...characters: readonly string[]): string | undefined {
    const next = this.#text[this.#at];
    if (next === undefined || !characters.includes(next)) {
      return undefined;
    }
    this.#at += 1;
    return next;
  }

  /** Moves past the digits that come next, carrying on from the digits before them. */
  digits(before = 0n): Digits {
    const start = this.#at;
    let value = before;
    for (;;) {
      const digit = this.#text.charCodeAt(this.#at) - DIGIT_ZERO;
      if (!(digit >= 0 && digit <= 9)) {
        return { count: this.#at - start, value };
      }
      value = value * 10n + BigInt(digit);
      this.#at += 1;
    }
  }
}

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
interface NumberFault {
  readonly at: number;
  readonly why: string;
}

/**
 * The exact number a text is, by the grammar of a JSON number (RFC 8259, section 6).
 * Nothing goes through a double. YAML writes numbers in more ways; those are refused.
 */
export function exactOfText(text: string): Result<Exact, NumberFault> {
  const cursor = new Cursor(text);
  const fault = (why: string): Result<Exact, NumberFault> => ({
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
  return { ok: true, value: canonical(coefficient, power.value - BigInt(all.count)) };
}

/** The double nearest a number. The language's own reading of a decimal rounds it once. */
function nearestDouble(value: Exact): number {
  return Number(`${String(value.coefficient)}e${String(value.exponent)}`);
}

/**
 * The double that stands for a number: the one whose shortest decimal is that number. Where
 * there is none, the error holds the nearest double, which is another number.
 */
export function toDouble(value: Exact): Result<number, { readonly nearest: number }> {
  const nearest = nearestDouble(value);
  if (Number.isFinite(nearest)) {
    const back = exactOfDouble(nearest);
    if (back.coefficient === value.coefficient && back.exponent === value.exponent) {
      return { ok: true, value: nearest };
    }
  }
  return { ok: false, error: { nearest } };
}

function aligned(a: Exact, b: Exact): readonly [bigint, bigint] {
  const low = a.exponent < b.exponent ? a.exponent : b.exponent;
  return [a.coefficient * 10n ** (a.exponent - low), b.coefficient * 10n ** (b.exponent - low)];
}

/** Negative, zero or positive as `a` is below, equal to or above `b`. */
export function compare(a: Exact, b: Exact): number {
  const [x, y] = aligned(a, b);
  if (x === y) {
    return 0;
  }
  return x < y ? -1 : 1;
}

export function isWhole(value: Exact): boolean {
  return value.exponent >= 0n;
}

export function isMultipleOf(value: Exact, step: Exact): boolean {
  const [x, y] = aligned(value, step);
  return y !== 0n && x % y === 0n;
}

/** The stated value a JSON value is. */
export function constantOf(value: JsonValue): Constant {
  if (value === null) {
    return { kind: 'null' };
  }
  if (typeof value === 'boolean') {
    return { kind: 'boolean', value };
  }
  if (typeof value === 'number') {
    return { kind: 'number', value: exactOfDouble(value) };
  }
  if (typeof value === 'string') {
    return { kind: 'string', value };
  }
  if (Array.isArray(value)) {
    return { kind: 'array', items: value.map((item) => constantOf(item)) };
  }
  return {
    kind: 'object',
    members: new Map(Object.entries(value).map(([key, member]) => [key, constantOf(member)])),
  };
}

/** The JSON value a stated value is, as a JavaScript program holds it. */
export function jsonOf(constant: Constant): JsonValue {
  switch (constant.kind) {
    case 'null':
      return null;
    case 'boolean':
    case 'string':
      return constant.value;
    case 'number':
      return nearestDouble(constant.value);
    case 'array':
      return constant.items.map((item) => jsonOf(item));
    case 'object':
      return Object.fromEntries(
        [...constant.members].map(([key, member]) => [key, jsonOf(member)]),
      );
  }
}

function sameMembers(members: ReadonlyMap<string, Constant>, value: JsonValue): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const entries = Object.entries(value);
  return (
    entries.length === members.size &&
    entries.every(([key, member]) => {
      const stated = members.get(key);
      return stated !== undefined && isConstant(stated, member);
    })
  );
}

/** Whether a JSON value is the stated value, numbers compared exactly. */
export function isConstant(constant: Constant, value: JsonValue): boolean {
  switch (constant.kind) {
    case 'null':
      return value === null;
    case 'boolean':
    case 'string':
      return value === constant.value;
    case 'number':
      return typeof value === 'number' && compare(constant.value, exactOfDouble(value)) === 0;
    case 'array':
      return (
        Array.isArray(value) &&
        value.length === constant.items.length &&
        constant.items.every((item, index) => {
          const given = value[index];
          return given !== undefined && isConstant(item, given);
        })
      );
    case 'object':
      return sameMembers(constant.members, value);
  }
}
