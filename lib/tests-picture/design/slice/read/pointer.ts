/**
 * Where the steps of a JSON Pointer lead in a document, and the node a reference names. The
 * grammars of both are in `grammar/`.
 */

import { stepOfIndex } from '../grammar/pointer.js';
import { readReference } from '../grammar/reference.js';

import { notRead, notYetBuilt } from './source.js';
import type { Steps } from '../../types/place.js';
import type { Read, SourceNode, TextNode } from './source.js';

function child(node: SourceNode, step: string): SourceNode | undefined {
  switch (node.kind) {
    case 'object':
      return node.members.get(step);
    case 'array':
      return node.items.find((_item, index) => stepOfIndex(index) === step);
    case 'null':
    case 'boolean':
    case 'number':
    case 'string':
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

/** The node a reference names in its own document. Its place says the steps that lead to it. */
export function targetOf(root: SourceNode, reference: TextNode): Read<SourceNode> {
  const text = reference.value;
  const read = readReference(text);
  if (!read.ok) {
    return notRead(reference, 'reference with no target', read.error.why);
  }
  switch (read.value.to) {
    case 'another document':
      return notYetBuilt(reference, 'references to other documents', text);
    case 'anchor':
      return notYetBuilt(reference, 'references to an anchor', text);
    case 'steps': {
      const target = nodeAt(root, read.value.steps);
      return target === undefined
        ? notRead(reference, 'reference with no target', text)
        : { ok: true, value: target };
    }
  }
}
