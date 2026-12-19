/**
 * The grammar of a templated address: text, with variables written `{name}`; and of the
 * keys of a document's paths, each of which is one or names an extension.
 */

import type { TemplatePart } from '../../model.js';

import type { Result } from '../read/source.js';

import { Cursor } from './cursor.js';

/** An address with its own text beside its parts, so that no writer puts it together again. */
export interface Template {
  readonly template: string;
  readonly path: readonly TemplatePart[];
}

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
export function readTemplate(template: string): Result<Template, TemplateFault> {
  const cursor = new Cursor(template);
  const path: TemplatePart[] = [];
  while (!cursor.ended) {
    const text = cursor.until(OPENS, CLOSES);
    if (text !== '') {
      path.push({ part: 'text', text });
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
    path.push({ part: 'variable', name });
  }
  return { ok: true, value: { template, path } };
}

/** What a key of a document's paths is, by how it starts: neither is no key of them. */
export function kindOfPathsKey(key: string): 'path' | 'extension' | 'neither' {
  const cursor = new Cursor(key);
  if (cursor.take('/') !== undefined) {
    return 'path';
  }
  return cursor.take('x') !== undefined && cursor.take('-') !== undefined ? 'extension' : 'neither';
}
