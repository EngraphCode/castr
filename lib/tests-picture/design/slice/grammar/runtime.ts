/**
 * The grammar of a runtime expression, and its reverse: the text by which a description says what is read of a
 * request or a response while an API runs (OpenAPI 3.2.0, "Runtime Expressions").
 */

import { nothingElse } from '../../nothing-else.js';
import type { Runtime } from '../../types/runtime.js';

import { Cursor } from './cursor.js';
import { isToken } from './media-type.js';
import { printPointer, readPointer } from './pointer.js';

type Read = Extract<Runtime, { readonly part: unknown }>;

const STARTS = '$';
const OPENS = '{';
const CLOSES = '}';

/** The name of each thing that is read whole. */
const NAMES: Readonly<Record<Exclude<Runtime, Read>['from'], string>> = {
  url: 'url',
  method: 'method',
  status: 'statusCode',
};

const ALONE: ReadonlyMap<string, Runtime> = new Map<string, Runtime>([
  [NAMES.url, { from: 'url' }],
  [NAMES.method, { from: 'method' }],
  [NAMES.status, { from: 'status' }],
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

function printPart(part: Read['part']): string | undefined {
  if (part.of === 'body') {
    const { of, steps, ...left } = part;
    nothingElse(left);
    return steps.length === 0 ? of : `${of}#${printPointer(steps)}`;
  }
  const { of, name, ...left } = part;
  nothingElse(left);
  return of === 'header' && !isToken(name) ? undefined : `${of}.${name}`;
}

/**
 * The text that reads the same at run time, or nothing where no text does: the name of a header
 * is a token, and an edit can make one that is not.
 */
export function printRuntime(runtime: Runtime): string | undefined {
  if (!('part' in runtime)) {
    const { from, ...left } = runtime;
    nothingElse(left);
    return `${STARTS}${NAMES[from]}`;
  }
  const { from, part, ...left } = runtime;
  nothingElse(left);
  const printed = printPart(part);
  return printed === undefined ? undefined : `${STARTS}${from}.${printed}`;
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
