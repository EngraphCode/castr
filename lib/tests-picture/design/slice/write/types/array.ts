/**
 * The array family.
 */

import { factory } from 'typescript';
import type { TypeNode } from 'typescript';

import type { ArrayPart } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { allOf, mapped, notYetBuilt, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Scope } from './scope.js';

export function writeArray(
  part: 'any' | ArrayPart,
  at: ModelPlace,
  scope: Scope,
): Written<TypeNode> {
  if (part === 'any' || part.after === 'unstated') {
    return notYetBuilt(at, 'arrays', 'nothing is said of the items');
  }
  // A count of items is not in the type: Zod checks it.
  const { after, length = {}, positions, contains, distinct, ...left } = part;
  const { least: _least, most: _most, ...counts } = length;
  nothingElse(counts);
  const others = { positions, contains, distinct };
  const item = scope.write(after, within(at, { step: 'after' }));
  const type = mapped(item, (items) => factory.createArrayTypeNode(items));
  const written = allOf<TypeNode>([type, ...refuseOthers(at, 'arrays', others, left)]);
  return written.ok ? type : written;
}
