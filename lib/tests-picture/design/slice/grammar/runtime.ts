/**
 * The grammar of a runtime expression, the text by which a description says what is read of a
 * request or a response while an API runs (OpenAPI 3.2.0, "Runtime Expressions").
 */

import type { Runtime } from '../../types/runtime.js';

import { Cursor } from './cursor.js';
import { isToken } from './media-type.js';
import { readPointer } from './pointer.js';

type Read = Extract<Runtime, { readonly part: unknown }>;

const STARTS = '$';
const OPENS = '{';
const CLOSES = '}';

const ALONE: ReadonlyMap<string, Runtime> = new Map<string, Runtime>([
  ['url', { from: 'url' }],
  ['method', { from: 'method' }],
  ['statusCode', { from: 'status' }],
]);

/** What is read of a body: all of it, or what a pointer after `#` leads to. */
function readBody(text: Cursor): Read['part'] | undefined {
  if (text.ended) {
    return { of: 'body', steps: [] };
  }
  const steps = text.take('#') === undefined ? undefined : readPointer(text.until());
  return steps?.ok === true ? { of: 'body', steps: steps.value } : undefined;
}

function readPart(text: Cursor): Read['part'] | undefined {
  const of = text.until('.', '#');
  if (of === 'body') {
    return readBody(text);
  }
  if (text.take('.') === undefined) {
    return undefined;
  }
  const name = text.until();
  if (of === 'header') {
    return isToken(name) ? { of, name } : undefined;
  }
  return of === 'query' || of === 'path' ? { of, name } : undefined;
}

/** What a text reads at run time, or nothing where it is no runtime expression. */
export function readRuntime(expression: string): Runtime | undefined {
  const text = new Cursor(expression);
  if (text.take(STARTS) === undefined) {
    return undefined;
  }
  const from = text.until('.');
  if (text.take('.') === undefined) {
    return ALONE.get(from);
  }
  const part = from === 'request' || from === 'response' ? readPart(text) : undefined;
  return part === undefined || (from !== 'request' && from !== 'response')
    ? undefined
    : { from, part };
}

/** Whether a text holds a runtime expression in braces, which is read wherever it stands. */
export function holdsRuntime(text: string): boolean {
  const cursor = new Cursor(text);
  while (!cursor.ended) {
    cursor.until(OPENS);
    cursor.take(OPENS);
    const start = new Cursor(text, cursor.at);
    if (readRuntime(start.until(CLOSES)) !== undefined && !start.ended) {
      return true;
    }
  }
  return false;
}
