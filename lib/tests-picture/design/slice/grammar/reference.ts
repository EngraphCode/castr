/**
 * The grammar of a reference, and its reverse. A reference is a URI (RFC 3986) whose
 * fragment is a JSON Pointer (RFC 6901, section 6) or the name of an anchor.
 *
 * A name is data until it is printed. The pointer is printed first, and then each character
 * of it that a fragment cannot hold is escaped; one that a fragment can hold is left as it
 * is. Reading undoes the two in the other order.
 */

import type { Steps } from '../../types/place.js';
import type { Result } from '../read/source.js';

import { Cursor } from './cursor.js';
import { printPointer, readPointer } from './pointer.js';

/** Where a document holds the schemas it names, and the name of one. */
export type NamedSteps = readonly ['$defs', string] | readonly ['components', 'schemas', string];

/** What a reference says: steps or an anchor in its own document, or another document. */
type Reference =
  | { readonly to: 'steps'; readonly steps: Steps }
  | { readonly to: 'anchor'; readonly name: string }
  | { readonly to: 'another document' };

/** Why a text is no reference. */
interface ReferenceFault {
  readonly why: string;
}

const FRAGMENT = '#';
const ESCAPE = '%';

/** The characters a fragment can hold and `encodeURIComponent` would escape. */
const HELD: ReadonlySet<string> = new Set(['$', '&', '+', ',', '/', ';', '=', ':', '@', '?']);

/** A character as a fragment has it, or nothing where it is half of one, which no URI can say. */
function printCharacter(character: string): string | undefined {
  const point = character.codePointAt(0) ?? 0;
  if (point >= 0xd800 && point <= 0xdfff) {
    return undefined;
  }
  return HELD.has(character) ? character : encodeURIComponent(character);
}

/** The reference to a schema of this document, by the steps that lead to it. */
export function printReference(steps: NamedSteps): string | undefined {
  let text = FRAGMENT;
  for (const character of printPointer(steps)) {
    const printed = printCharacter(character);
    if (printed === undefined) {
      return undefined;
    }
    text += printed;
  }
  return text;
}

/** A fragment with its escapes undone, or nothing where one is not of whole characters. */
function unescaped(fragment: string): string | undefined {
  try {
    return decodeURIComponent(fragment);
  } catch (thrown: unknown) {
    if (!(thrown instanceof URIError)) {
      throw thrown;
    }
    return undefined;
  }
}

function fault(why: string): { readonly ok: false; readonly error: ReferenceFault } {
  return { ok: false, error: { why } };
}

/** Reads a reference. One that is empty is to the whole of its own document. */
export function readReference(text: string): Result<Reference, ReferenceFault> {
  const cursor = new Cursor(text);
  if (cursor.until(FRAGMENT) !== '') {
    return { ok: true, value: { to: 'another document' } };
  }
  cursor.take(FRAGMENT);
  const fragment = cursor.until();
  for (const character of fragment) {
    if (character !== ESCAPE && printCharacter(character) !== character) {
      return fault('a character that a reference holds only when it is escaped');
    }
  }
  const said = unescaped(fragment);
  if (said === undefined) {
    return fault('a percent escape that stands for no character');
  }
  if (said !== '' && new Cursor(said).take('/') === undefined) {
    return { ok: true, value: { to: 'anchor', name: said } };
  }
  const steps = readPointer(said);
  return steps.ok
    ? { ok: true, value: { to: 'steps', steps: steps.value } }
    : fault(steps.error.why);
}
