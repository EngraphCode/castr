/**
 * The grammar of a templated address: text, with variables written `{name}`.
 */

import type { TemplatePart } from '../../model.js';

import type { Result } from './source.js';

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

/** Moves over a text once, from its start to its end. */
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

  /** Moves past one character where it is the next. */
  take(character: string): boolean {
    const next = this.#text[this.#at] === character;
    this.#at += next ? 1 : 0;
    return next;
  }

  /** Moves to the next brace, or the end, and gives what it passed. */
  untilBrace(): string {
    let passed = '';
    while (!this.ended) {
      const character = this.#text.charAt(this.#at);
      if (character === OPENS || character === CLOSES) {
        break;
      }
      passed += character;
      this.#at += 1;
    }
    return passed;
  }
}

function fault(at: number, why: string): { readonly ok: false; readonly error: TemplateFault } {
  return { ok: false, error: { at, why } };
}

/** Reads a templated address to its end. */
export function readTemplate(template: string): Result<Template, TemplateFault> {
  const cursor = new Cursor(template);
  const path: TemplatePart[] = [];
  while (!cursor.ended) {
    const text = cursor.untilBrace();
    if (text !== '') {
      path.push({ part: 'text', text });
    }
    if (cursor.ended) {
      break;
    }
    const opened = cursor.at;
    if (!cursor.take(OPENS)) {
      return fault(opened, 'a variable closes that was not opened');
    }
    const name = cursor.untilBrace();
    if (!cursor.take(CLOSES)) {
      return fault(opened, 'a variable opens and is not closed');
    }
    if (name === '') {
      return fault(opened, 'a variable has no name');
    }
    path.push({ part: 'variable', name });
  }
  return { ok: true, value: { template, path } };
}
