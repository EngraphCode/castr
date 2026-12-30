/**
 * The grammar of the version of OpenAPI a document is in, and its reverse: three numbers with
 * a point between them, and a label after a hyphen where there is one.
 */

import type { Version } from '../../types/version.js';
import { nothingElse } from '../../nothing-else.js';

import { Cursor } from './cursor.js';

const POINT = '.';
const HYPHEN = '-';

/**
 * A number, or nothing where none is next. One written with a zero before it is none, for the
 * zero would be lost.
 */
function readNumber(cursor: Cursor): bigint | undefined {
  if (cursor.take('0') !== undefined) {
    return cursor.digits().count === 0 ? 0n : undefined;
  }
  const { count, value } = cursor.digits();
  return count === 0 ? undefined : value;
}

/** The label after the numbers: one that is there is not empty. */
function readLabel(cursor: Cursor): string | undefined {
  return cursor.take(HYPHEN) === undefined || cursor.ended ? undefined : cursor.until();
}

/** The version a text says, or nothing where it is none. */
export function readVersion(text: string): Version | undefined {
  const cursor = new Cursor(text);
  const major = readNumber(cursor);
  const first = cursor.take(POINT);
  const minor = readNumber(cursor);
  const second = cursor.take(POINT);
  const patch = readNumber(cursor);
  if (
    major === undefined ||
    first === undefined ||
    minor === undefined ||
    second === undefined ||
    patch === undefined
  ) {
    return undefined;
  }
  if (cursor.ended) {
    return { major, minor, patch };
  }
  const label = readLabel(cursor);
  return label === undefined ? undefined : { major, minor, patch, label };
}

/** The text of a version, which reads as the same parts. */
export function printVersion({ major, minor, patch, label, ...left }: Version): string {
  nothingElse(left);
  const numbers = `${major}${POINT}${minor}${POINT}${patch}`;
  return label === undefined ? numbers : `${numbers}${HYPHEN}${label}`;
}
