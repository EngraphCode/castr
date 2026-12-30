/**
 * The array family.
 */

import type { ArrayPart } from '../../../model.js';
import { allOf, joined, notYetBuilt, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { JsonSchema, Scope } from './scope.js';

function writeLeast(least: bigint | undefined, at: ModelPlace): Written<JsonSchema> {
  if (least === undefined) {
    return { ok: true, value: {} };
  }
  const count = Number(least);
  return Number.isSafeInteger(count)
    ? { ok: true, value: { minItems: count } }
    : notYetBuilt(at, 'arrays', 'a count beyond any array');
}

export function writeArray(
  part: 'any' | ArrayPart,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  if (part === 'any' || part.after === 'unstated') {
    return notYetBuilt(at, 'arrays', 'nothing is said of the items');
  }
  const { after, length = {}, positions, contains, distinct, ...left } = part;
  const { least, most, ...counts } = length;
  const said = joined(
    writeLeast(least, at),
    allOf([
      ...refuseOthers(at, 'arrays', { positions, contains, distinct }, left),
      ...refuseOthers(at, 'arrays', { most }, counts),
    ]),
    (schema) => schema,
  );
  return joined(scope.writeWithin(after, within(at, { step: 'after' })), said, (items, count) => ({
    items,
    ...count,
  }));
}
