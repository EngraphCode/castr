/**
 * The array family.
 */

import type { Expression } from 'typescript';

import type { ArrayPart } from '../../../model.js';
import { allOf, notYetBuilt, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { zod } from './scope.js';
import type { Scope } from './scope.js';

export function writeArray(
  part: 'any' | ArrayPart,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  if (part === 'any') {
    return notYetBuilt(at, 'arrays', 'nothing is said of the items');
  }
  const { after, ...others } = part;
  const item =
    after === 'unstated'
      ? notYetBuilt(at, 'arrays', 'nothing is said of the items')
      : scope.write(after, within(at, { step: 'after' }));
  const written = allOf([item, ...refuseOthers(at, 'arrays', others)]);
  return written.ok ? { ok: true, value: zod('array', ...written.value) } : written;
}
