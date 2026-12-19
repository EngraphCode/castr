/**
 * The grammar of a number in YAML's core schema (YAML 1.2, section 10.3.2), as far as it
 * tells a text that is a number from one that is not. An infinity and what is not a number
 * have words of their own there, and are not here.
 */

import { Cursor } from './cursor.js';

const OCTAL = ['0', '1', '2', '3', '4', '5', '6', '7'] as const;
const DECIMAL = [...OCTAL, '8', '9'] as const;
const HEXADECIMAL = [
  ...DECIMAL,
  ...['a', 'b', 'c', 'd', 'e', 'f'],
  ...['A', 'B', 'C', 'D', 'E', 'F'],
] as const;

/** Moves past the digits that come next, and says whether there were any. */
function passes(cursor: Cursor, digits: readonly string[]): boolean {
  const start = cursor.at;
  while (cursor.take(...digits) !== undefined) {
    // Any number of them may stand here.
  }
  return cursor.at > start;
}

function isInBase(text: string, sign: string, digits: readonly string[]): boolean {
  const cursor = new Cursor(text);
  const starts = cursor.take('0') !== undefined && cursor.take(sign) !== undefined;
  return starts && passes(cursor, digits) && cursor.ended;
}

function isDecimal(text: string): boolean {
  const cursor = new Cursor(text);
  cursor.take('-', '+');
  const whole = passes(cursor, DECIMAL);
  const fraction = cursor.take('.') !== undefined && passes(cursor, DECIMAL);
  if (!whole && !fraction) {
    return false;
  }
  if (cursor.take('e', 'E') === undefined) {
    return cursor.ended;
  }
  cursor.take('-', '+');
  return passes(cursor, DECIMAL) && cursor.ended;
}

export function isYamlNumber(text: string): boolean {
  return isDecimal(text) || isInBase(text, 'o', OCTAL) || isInBase(text, 'x', HEXADECIMAL);
}
