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

/** The number a finite double is, every digit of it: no double needs more than these. */
function exactlyOfDouble(value: number): Exact {
  let whole = value;
  let halvings = 0n;
  while (!Number.isInteger(whole)) {
    whole *= 2;
    halvings += 1n;
  }
  return canonical(BigInt(whole) * 5n ** halvings, -halvings);
}

function isSame(a: Exact, b: Exact): boolean {
  return a.coefficient === b.coefficient && a.exponent === b.exponent;
}

/**
 * The double that stands for a number: the one that is that number, or whose shortest
 * decimal is. Where there is none, the error holds the nearest double, which is another
 * number.
 */
export function toDouble(value: Exact): Result<number, { readonly nearest: number }> {
  const nearest = nearestDouble(value);
  const stands =
    Number.isFinite(nearest) &&
    (isSame(exactOfDouble(nearest), value) || isSame(exactlyOfDouble(nearest), value));
  return stands ? { ok: true, value: nearest } : { ok: false, error: { nearest } };
}

function signOf(value: bigint): number {
  if (value === 0n) {
    return 0;
  }
  return value < 0n ? -1 : 1;
}

/** How many digits stand before the decimal point: the power of ten just above a number. */
function magnitude({ coefficient, exponent }: Exact): bigint {
  const size = coefficient < 0n ? -coefficient : coefficient;
  let digits = 0n;
  for (let power = 1n; power <= size; power *= 10n) {
    digits += 1n;
  }
  return digits + exponent;
}

/**
 * Negative, zero or positive as `a` is below, equal to or above `b`. The two are brought to
 * one power of ten only where they are of one magnitude, so a great exponent costs nothing.
 */
export function compare(a: Exact, b: Exact): number {
  const sign = signOf(a.coefficient);
  if (sign !== signOf(b.coefficient)) {
    return Math.sign(sign - signOf(b.coefficient));
  }
  const apart = magnitude(a) - magnitude(b);
  if (sign === 0 || apart !== 0n) {
    return sign * signOf(apart);
  }
  const low = a.exponent < b.exponent ? a.exponent : b.exponent;
  const x = a.coefficient * 10n ** (a.exponent - low);
  const y = b.coefficient * 10n ** (b.exponent - low);
  return signOf(x - y);
}

export function isWhole(value: Exact): boolean {
  return value.exponent >= 0n;
}

/** The remainder of `10 ** power` by a divisor, with no number greater than its square. */
function powerOfTenModulo(power: bigint, divisor: bigint): bigint {
  let left = 1n % divisor;
  let square = 10n % divisor;
  for (let rest = power; rest > 0n; rest /= 2n) {
    left = rest % 2n === 0n ? left : (left * square) % divisor;
    square = (square * square) % divisor;
  }
  return left;
}

/**
 * Whether a number is a whole number of steps. Nothing is a multiple of 0. A number whose
 * last digit stands below the step's last digit is none, since neither digit is 0.
 */
export function isMultipleOf(value: Exact, step: Exact): boolean {
  if (step.coefficient === 0n || value.coefficient === 0n) {
    return step.coefficient !== 0n;
  }
  const power = value.exponent - step.exponent;
  return (
    power >= 0n &&
    (value.coefficient * powerOfTenModulo(power, step.coefficient)) % step.coefficient === 0n
  );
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

/** A number that no double stands for, and the double nearest it. */
interface NoDouble {
  readonly value: Exact;
  readonly nearest: number;
}

function jsonItems(items: readonly Constant[]): Result<JsonValue, NoDouble> {
  const made: JsonValue[] = [];
  for (const item of items) {
    const value = jsonOf(item);
    if (!value.ok) {
      return value;
    }
    made.push(value.value);
  }
  return { ok: true, value: made };
}

function jsonMembers(members: ReadonlyMap<string, Constant>): Result<JsonValue, NoDouble> {
  const made = new Map<string, JsonValue>();
  for (const [key, member] of members) {
    const value = jsonOf(member);
    if (!value.ok) {
      return value;
    }
    made.set(key, value.value);
  }
  return { ok: true, value: Object.fromEntries(made) };
}

/**
 * The JSON value a stated value is, as a JavaScript program holds it. There is none where a
 * number in it has no double, and the first such number is the error.
 */
export function jsonOf(constant: Constant): Result<JsonValue, NoDouble> {
  switch (constant.kind) {
    case 'null':
      return { ok: true, value: null };
    case 'boolean':
    case 'string':
      return { ok: true, value: constant.value };
    case 'number': {
      const double = toDouble(constant.value);
      return double.ok
        ? double
        : { ok: false, error: { value: constant.value, nearest: double.error.nearest } };
    }
    case 'array':
      return jsonItems(constant.items);
    case 'object':
      return jsonMembers(constant.members);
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

function isDouble(stated: Exact, value: number): boolean {
  const double = toDouble(stated);
  return double.ok && double.value === value;
}

/** Whether a JSON value is the stated value: a number is the double that stands for it. */
export function isConstant(constant: Constant, value: JsonValue): boolean {
  switch (constant.kind) {
    case 'null':
      return value === null;
    case 'boolean':
    case 'string':
      return value === constant.value;
    case 'number':
      return typeof value === 'number' && isDouble(constant.value, value);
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
