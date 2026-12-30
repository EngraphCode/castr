/**
 * The grammar of a media type or a range of them (RFC 9110, sections 8.3.1 and 12.5.1), and
 * its reverse.
 *
 * HTTP gives the letters of a type, a subtype and a parameter's name no case, and lets a
 * parameter's value be quoted or not. So one media type has many texts and, here, one set of
 * parts: it is read into small letters and plain values, and prints in one way.
 */

import type { MediaRange } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import type { Result } from '../result.js';

import { Cursor } from './cursor.js';

/** What stops a text being a media type, and the offset it stops at. */
interface MediaTypeFault {
  readonly at: number;
  readonly why: string;
}

const SMALL = 'abcdefghijklmnopqrstuvwxyz';
const CAPITAL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SMALL_OF: ReadonlyMap<string, string> = new Map(
  [...CAPITAL].map((letter, index) => [letter, SMALL.charAt(index)]),
);
const TOKEN: ReadonlySet<string> = new Set([...SMALL, ...CAPITAL, ..."0123456789!#$%&'*+-.^_`|~"]);
const OPEN = '*';
const QUOTE = '"';
const ESCAPE = '\\';
const BLANKS = [' ', '\t'] as const;

function fault(at: number, why: string): { readonly ok: false; readonly error: MediaTypeFault } {
  return { ok: false, error: { at, why } };
}

/** The characters of a token that come next, which may be none. */
function readToken(cursor: Cursor): string {
  let token = '';
  for (;;) {
    const character = cursor.take(...TOKEN);
    if (character === undefined) {
      return token;
    }
    token += character;
  }
}

/** Whether a text is one token of HTTP, whole. */
export function isToken(text: string): boolean {
  return text !== '' && [...text].every((character) => TOKEN.has(character));
}

/** A token whose letters have no case. */
function readName(cursor: Cursor): string {
  let name = '';
  for (const character of readToken(cursor)) {
    name += SMALL_OF.get(character) ?? character;
  }
  return name;
}

/** Whether a quoted value can hold a character: a blank, or one that is seen. */
function isQuotable(character: string): boolean {
  return character === '\t' || (character >= ' ' && character <= '~') || isBeyondAscii(character);
}

/** HTTP sends these as they are and gives them no meaning. */
function isBeyondAscii(character: string): boolean {
  return character >= '\u0080' && character <= '\u00ff';
}

/** What stands between the quotes, the opening one being taken. */
function readQuoted(cursor: Cursor): string | undefined {
  let value = '';
  for (;;) {
    const passed = cursor.until(QUOTE, ESCAPE);
    value += passed;
    if (![...passed].every(isQuotable)) {
      return undefined;
    }
    if (cursor.take(QUOTE) !== undefined) {
      return value;
    }
    cursor.take(ESCAPE);
    const escaped = cursor.next();
    if (escaped === undefined || !isQuotable(escaped)) {
      return undefined;
    }
    value += escaped;
  }
}

function passBlanks(cursor: Cursor): void {
  while (cursor.take(...BLANKS) !== undefined) {
    // Any number of them may stand here.
  }
}

/** The parameters, each after a semicolon. One may be left out, as HTTP lets a sender. */
function readParameters(cursor: Cursor): Result<ReadonlyMap<string, string>, MediaTypeFault> {
  const parameters = new Map<string, string>();
  for (;;) {
    passBlanks(cursor);
    if (cursor.ended) {
      return { ok: true, value: parameters };
    }
    if (cursor.take(';') === undefined) {
      return fault(cursor.at, 'a parameter follows a semicolon');
    }
    passBlanks(cursor);
    const start = cursor.at;
    const name = readName(cursor);
    if (name === '') {
      continue;
    }
    if (cursor.take('=') === undefined) {
      return fault(cursor.at, 'a parameter has a value');
    }
    const value =
      cursor.take(QUOTE) === undefined ? readToken(cursor) || undefined : readQuoted(cursor);
    if (value === undefined) {
      return fault(cursor.at, 'a value is a token, or is quoted');
    }
    if (parameters.has(name)) {
      return fault(start, 'a parameter is given twice');
    }
    parameters.set(name, value);
  }
}

/** Reads a media type or a range of them to its end. */
export function readMediaType(text: string): Result<MediaRange, MediaTypeFault> {
  const cursor = new Cursor(text);
  const type = readName(cursor);
  if (type === '' || cursor.take('/') === undefined) {
    return fault(cursor.at, 'a type is followed by /');
  }
  const start = cursor.at;
  const subtype = readName(cursor);
  if (subtype === '') {
    return fault(start, 'a subtype follows /');
  }
  if (type === OPEN && subtype !== OPEN) {
    return fault(start, 'only any subtype may follow any type');
  }
  const parameters = readParameters(cursor);
  return parameters.ok
    ? { ok: true, value: { type, subtype, parameters: parameters.value } }
    : parameters;
}

function printValue(value: string): string {
  if (isToken(value)) {
    return value;
  }
  let text = QUOTE;
  for (const character of value) {
    text += character === QUOTE || character === ESCAPE ? `${ESCAPE}${character}` : character;
  }
  return `${text}${QUOTE}`;
}

/**
 * The text of a media type or a range of them, which reads as the same parts. Parts that no
 * text reads as, which only an edit can make, are found by `faultsIn`.
 */
export function printMediaType({ type, subtype, parameters, ...left }: MediaRange): string {
  nothingElse(left);
  let text = `${type}/${subtype}`;
  for (const [name, value] of parameters) {
    text += `;${name}=${printValue(value)}`;
  }
  return text;
}
