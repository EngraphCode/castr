/**
 * The grammar of several values in one text, a line each, as OpenAPI 3.2 has the text of
 * `Set-Cookie`. LF or CRLF ends a line, and the last may go without. A line with nothing on it
 * is no value.
 */

import { Cursor } from './cursor.js';

const LINE_FEED = '\n';
const CARRIAGE_RETURN = '\r';

export function valuesOnLines(text: string): readonly string[] {
  const cursor = new Cursor(text);
  const values: string[] = [];
  while (!cursor.ended) {
    const value = cursor.until(LINE_FEED, CARRIAGE_RETURN);
    if (value !== '') {
      values.push(value);
    }
    cursor.take(LINE_FEED, CARRIAGE_RETURN);
  }
  return values;
}
