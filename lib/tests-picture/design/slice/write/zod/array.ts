/**
 * The array family.
 */

import type { Expression } from 'typescript';

import type { ArrayPart } from '../../../model.js';
import { callMethod, numberNode } from '../../tree.js';
import { allOf, joined, notYetBuilt, refuseOthers, unexpressible, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { zod } from './scope.js';
import type { Scope } from './scope.js';

/** The least count of items, as the argument of `.min`, where one is stated. */
function writeLeast(
  { least, most, ...left }: NonNullable<ArrayPart['length']>,
  at: ModelPlace,
): Written<readonly Expression[]> {
  const count = least === undefined ? undefined : Number(least);
  const refused = [
    ...refuseOthers(at, 'arrays', { most }, left),
    ...(count === undefined || Number.isSafeInteger(count)
      ? []
      : [unexpressible(at, 'arrays', 'no double is this count')]),
  ];
  return joined(
    allOf(count === undefined ? [] : [{ ok: true, value: count }]),
    allOf(refused),
    (counts) => counts.map(numberNode),
  );
}

export function writeArray(
  part: 'any' | ArrayPart,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  if (part === 'any') {
    return notYetBuilt(at, 'arrays', 'nothing is said of the items');
  }
  const { after, length = {}, positions, contains, distinct, ...left } = part;
  const others = { positions, contains, distinct };
  const item =
    after === 'unstated'
      ? notYetBuilt(at, 'arrays', 'nothing is said of the items')
      : scope.write(after, within(at, { step: 'after' }));
  const written = allOf([item, ...refuseOthers(at, 'arrays', others, left)]);
  return joined(written, writeLeast(length, at), (items, least) =>
    least.length === 0 ? zod('array', ...items) : callMethod(zod('array', ...items), 'min', least),
  );
}
