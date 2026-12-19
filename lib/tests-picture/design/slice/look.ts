/**
 * Finds what a reference is to, for those that need to know nothing else of a document.
 */

import type { DefinitionId, Shape } from '../model.js';
import { definitionAt } from '../root.js';
import type { Definitions, Root } from '../root.js';

/** Finds the shape a reference is to. */
export type Look = (to: DefinitionId) => Shape | undefined;

const LOOKS = new WeakMap<Definitions['shape'], Look>();

/** One document's look: always the same one, so that what is learnt by it can be kept. */
export function lookIn(root: Root): Look {
  const { shape } = root.definitions;
  const look = LOOKS.get(shape) ?? ((to) => definitionAt(root, 'shape', to)?.is);
  LOOKS.set(shape, look);
  return look;
}
