/**
 * The grammar of a JSON Pointer (RFC 6901), and its reverse: the steps a text says, and the
 * text of some steps. Each undoes the other, whatever the steps are.
 */

import type { Steps } from '../../types/place.js';
import type { Result } from '../read/source.js';

/** What stops a text being a JSON Pointer, and the offset it stops at. */
interface PointerFault {
  readonly at: number;
  readonly why: string;
}

const SEPARATOR = '/';
const ESCAPE = '~';

/** The character each escape stands for, by the character after `~`. */
const ESCAPED: ReadonlyMap<string | undefined, string> = new Map([
  ['0', ESCAPE],
  ['1', SEPARATOR],
]);

/** The same, the other way. */
const ESCAPES: ReadonlyMap<string, string> = new Map([
  [ESCAPE, '~0'],
  [SEPARATOR, '~1'],
]);

/** The decoded steps of a JSON Pointer. */
export function readPointer(text: string): Result<Steps, PointerFault> {
  if (text === '') {
    return { ok: true, value: [] };
  }
  if (text[0] !== SEPARATOR) {
    return { ok: false, error: { at: 0, why: 'a pointer starts with /' } };
  }
  const steps: string[] = [];
  let step = '';
  for (let at = 1; at < text.length; at += 1) {
    const character = text.charAt(at);
    if (character === SEPARATOR) {
      steps.push(step);
      step = '';
    } else if (character === ESCAPE) {
      const meant = ESCAPED.get(text[at + 1]);
      if (meant === undefined) {
        return { ok: false, error: { at, why: 'only 0 or 1 may follow ~' } };
      }
      step += meant;
      at += 1;
    } else {
      step += character;
    }
  }
  return { ok: true, value: [...steps, step] };
}

/** The JSON Pointer that says these steps. */
export function printPointer(steps: Steps): string {
  let text = '';
  for (const step of steps) {
    text += SEPARATOR;
    for (const character of step) {
      text += ESCAPES.get(character) ?? character;
    }
  }
  return text;
}

/** The step to an item of an array, the one way it is written: no sign and no leading 0. */
export function stepOfIndex(index: number): string {
  return String(index);
}
