/**
 * The grammar of JSON Pointer (RFC 6901), and the references that hold one.
 */

import { notRead, notYetBuilt } from './source.js';
import type { Read, Result, SourceNode, Steps, TextNode } from './source.js';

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

/** Reads the JSON Pointer that starts at an offset of a text and runs to its end. */
function pointerFrom(text: string, start: number): Result<Steps, PointerFault> {
  if (start === text.length) {
    return { ok: true, value: [] };
  }
  if (text[start] !== SEPARATOR) {
    return { ok: false, error: { at: start, why: 'a pointer starts with /' } };
  }
  const steps: string[] = [];
  let step = '';
  for (let at = start + 1; at < text.length; at += 1) {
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

/** The decoded steps of a JSON Pointer. */
export function readPointer(text: string): Result<Steps, PointerFault> {
  return pointerFrom(text, 0);
}

function child(node: SourceNode, step: string): SourceNode | undefined {
  switch (node.kind) {
    case 'object':
      return node.members.get(step);
    case 'array':
      return node.items.find((_item, index) => String(index) === step);
    default:
      return undefined;
  }
}

/** The node a pointer's steps lead to, where there is one. */
export function nodeAt(root: SourceNode, steps: Steps): SourceNode | undefined {
  let node: SourceNode | undefined = root;
  for (const step of steps) {
    node = node && child(node, step);
  }
  return node;
}

/**
 * The node a reference names in its own document. Its place says the steps that lead to
 * it. Nothing here decodes a percent escape, so a reference with one is unbuilt.
 */
export function targetOf(root: SourceNode, reference: TextNode): Read<SourceNode> {
  const text = reference.value;
  if (text[0] !== '#') {
    return notYetBuilt(reference, 'references to other documents', text);
  }
  if (text.includes('%')) {
    return notYetBuilt(reference, 'percent escapes in a reference', text);
  }
  if (text.length > 1 && text[1] !== SEPARATOR) {
    return notYetBuilt(reference, 'references to an anchor', text);
  }
  const steps = pointerFrom(text, 1);
  if (!steps.ok) {
    return notRead(reference, 'reference with no target', steps.error.why);
  }
  const target = nodeAt(root, steps.value);
  return target === undefined
    ? notRead(reference, 'reference with no target', text)
    : { ok: true, value: target };
}
