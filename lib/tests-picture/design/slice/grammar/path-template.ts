/**
 * The grammar of a templated address, and its reverse: text, with variables written `{name}`.
 * And the grammar of the keys of a document's paths, each of which is one or names an
 * extension.
 */

import type { TemplatePart } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';

import type { Result } from '../result.js';

import { Cursor } from './cursor.js';

/** What stops a text being a templated address, and the offset it stops at. */
interface TemplateFault {
  readonly at: number;
  readonly why: string;
}

const OPENS = '{';
const CLOSES = '}';

function fault(at: number, why: string): { readonly ok: false; readonly error: TemplateFault } {
  return { ok: false, error: { at, why } };
}

/** Reads a templated address to its end. */
export function readTemplate(template: string): Result<readonly TemplatePart[], TemplateFault> {
  const cursor = new Cursor(template);
  const parts: TemplatePart[] = [];
  while (!cursor.ended) {
    const text = cursor.until(OPENS, CLOSES);
    if (text !== '') {
      parts.push({ part: 'text', text });
    }
    if (cursor.ended) {
      break;
    }
    const opened = cursor.at;
    if (cursor.take(OPENS) === undefined) {
      return fault(opened, 'a variable closes that was not opened');
    }
    const name = cursor.until(OPENS, CLOSES);
    if (cursor.take(CLOSES) === undefined) {
      return fault(opened, 'a variable opens and is not closed');
    }
    if (name === '') {
      return fault(opened, 'a variable has no name');
    }
    parts.push({ part: 'variable', name });
  }
  return { ok: true, value: parts };
}

function printPart(one: TemplatePart): string {
  switch (one.part) {
    case 'text': {
      const { part: _part, text, ...left } = one;
      nothingElse(left);
      return text;
    }
    case 'variable': {
      const { part: _part, name, ...left } = one;
      nothingElse(left);
      return `${OPENS}${name}${CLOSES}`;
    }
  }
}

/**
 * The text of a templated address, which reads as the same parts. Parts that no text reads
 * as, which only an edit can make, are found by `faultsIn`.
 */
export function printTemplate(parts: readonly TemplatePart[]): string {
  let text = '';
  for (const one of parts) {
    text += printPart(one);
  }
  return text;
}

/** What a key of a document's paths is, by how it starts: neither is no key of them. */
export function kindOfPathsKey(key: string): 'path' | 'extension' | 'neither' {
  const cursor = new Cursor(key);
  if (cursor.take('/') !== undefined) {
    return 'path';
  }
  return cursor.take('x') !== undefined && cursor.take('-') !== undefined ? 'extension' : 'neither';
}
