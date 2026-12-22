/**
 * The grammar of what stands before a YAML document, as far as it states a version (YAML
 * 1.2, section 6.8.1): directives, comments and blank lines, from the start of the text or
 * from the `...` that ends the document before it.
 */

import { Cursor } from './cursor.js';
import { lineStarts } from './lines.js';

const BYTE_ORDER_MARK = '\ufeff';
const BLANKS = [' ', '\t'] as const;
const BREAKS = ['\n', '\r'] as const;

type Line =
  | { readonly is: 'version'; readonly major: bigint }
  | { readonly is: 'between' }
  | { readonly is: 'end of a document' }
  | { readonly is: 'other' };

function takesAll(cursor: Cursor, ...characters: readonly string[]): boolean {
  return characters.every((character) => cursor.take(character) !== undefined);
}

function passBlanks(cursor: Cursor): number {
  const start = cursor.at;
  while (cursor.take(...BLANKS) !== undefined) {
    // Any number of them may stand here.
  }
  return cursor.at - start;
}

/** The first part of a version, where that is all the directive says. */
function readVersion(cursor: Cursor): bigint | undefined {
  if (!takesAll(cursor, 'Y', 'A', 'M', 'L') || passBlanks(cursor) === 0) {
    return undefined;
  }
  const major = cursor.digits();
  if (major.count === 0 || cursor.take('.') === undefined || cursor.digits().count === 0) {
    return undefined;
  }
  const spaced = passBlanks(cursor) > 0;
  const ends =
    cursor.ended ||
    cursor.take(...BREAKS) !== undefined ||
    (spaced && cursor.take('#') !== undefined);
  return ends ? major.value : undefined;
}

function readLine(text: string, start: number): Line {
  const cursor = new Cursor(text, start);
  cursor.take(BYTE_ORDER_MARK);
  if (takesAll(cursor, '.', '.', '.')) {
    return { is: 'end of a document' };
  }
  if (cursor.take('%') !== undefined) {
    const major = readVersion(cursor);
    return major === undefined ? { is: 'between' } : { is: 'version', major };
  }
  passBlanks(cursor);
  return cursor.ended || cursor.take('#', ...BREAKS) !== undefined
    ? { is: 'between' }
    : { is: 'other' };
}

/**
 * The first part of the version stated by the line before an offset, `2` of `%YAML 2.0`.
 * There is none where that line is no directive, or is the second to state a version.
 */
export function yamlMajorBefore(text: string, offset: number): bigint | undefined {
  const [last, ...before] = lineStarts(text)
    .filter((start) => start < offset)
    .reverse()
    .map((start) => readLine(text, start));
  if (last?.is !== 'version') {
    return undefined;
  }
  const first = before.find(({ is }) => is !== 'between');
  return first === undefined || first.is === 'end of a document' ? last.major : undefined;
}
