/**
 * The choice family, as far as both writers share it: which choice a shape comes to, and
 * which branches can be written. Each writer says only what its format calls the choice.
 */

import { isDeepStrictEqual } from 'node:util';

import { object } from '../../build.js';
import type { Shape } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import { allOf, mapped, notYetBuilt, unbuiltShape, within } from './refusal.js';
import type { ModelPlace, Written } from './refusal.js';

/** Every shape made of other shapes. Only a choice is built. */
export type Combined = Extract<
  Shape,
  { readonly kind: 'all' | 'some' | 'one' | 'first' | 'not' | 'when' }
>;
type Choice = Extract<Shape, { readonly kind: 'some' | 'one' }>;
type WriteBranch<T> = (branch: Shape, at: ModelPlace) => Written<T>;

/** A choice with its branches written. */
interface WrittenChoice<T> {
  readonly kind: Choice['kind'];
  readonly branches: readonly T[];
}

/** `type: object` and no more: any object, with no policy for its keys. */
const ANY_OBJECT = object({});

function isChoice(shape: Shape): shape is Choice {
  return shape.kind === 'some' || shape.kind === 'one';
}

/** Whether every value a shape accepts is seen to be an object. A reference is not followed. */
function takesOnlyObjects(shape: Shape): boolean {
  switch (shape.kind) {
    case 'by-kind':
      return Object.entries(shape.kinds).every(
        ([kind, part]) => kind === 'object' || part === undefined,
      );
    case 'said':
    case 'tested':
      return takesOnlyObjects(shape.of);
    case 'some':
    case 'one':
      return shape.of.every(takesOnlyObjects);
    case 'all':
      return shape.of.some(takesOnlyObjects);
    case 'by-key':
      return true;
    case 'every':
    case 'none':
    case 'values':
    case 'template':
    case 'first':
    case 'not':
    case 'when':
    case 'reference':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
      return false;
  }
}

/**
 * Whether a branch states no policy for its keys. The object is then closed over the whole
 * choice and not branch by branch, so no such branch can be written alone.
 */
function leavesKeysUnstated(shape: Shape): boolean {
  if (shape.kind === 'said') {
    return leavesKeysUnstated(shape.of);
  }
  const part = shape.kind === 'by-kind' ? shape.kinds.object : undefined;
  return part !== undefined && part !== 'any' && part.rest === 'unstated';
}

/** The refusal of what is made of other shapes and is neither a choice nor a conjunction. */
function refusedWhole(
  shape: Extract<Combined, { readonly kind: 'first' | 'not' | 'when' }>,
  at: ModelPlace,
): Written<never> {
  if (shape.kind === 'when') {
    const { kind, test: _test, then: _then, otherwise: _otherwise, ...left } = shape;
    return unbuiltShape(left, at, 'choices', kind);
  }
  const { kind, of: _of, ...left } = shape;
  return unbuiltShape(left, at, 'choices', kind);
}

function writeBranches<T>(
  { kind, of, ...left }: Choice,
  at: ModelPlace,
  write: WriteBranch<T>,
): Written<WrittenChoice<T>> {
  nothingElse(left);
  const written = of.map((branch, index) => {
    const place = within(at, { step: 'branch', index });
    return leavesKeysUnstated(branch)
      ? notYetBuilt(place, 'choices', 'a branch leaves its unknown keys unstated')
      : write(branch, place);
  });
  return mapped(allOf(written), (branches) => ({ kind, branches }));
}

/**
 * Writes the branches of a choice, or refuses a shape that is not one.
 *
 * `type: object` beside a choice adds nothing where every branch takes objects only and
 * states its own policy for their keys, so there the choice alone is written. A branch
 * that is not seen to do so is refused.
 */
export function writeChoiceWith<T>(
  shape: Combined,
  at: ModelPlace,
  write: WriteBranch<T>,
): Written<WrittenChoice<T>> {
  if (isChoice(shape)) {
    return writeBranches(shape, at, write);
  }
  if (shape.kind !== 'all') {
    return refusedWhole(shape, at);
  }
  const { kind, of, unknownKeys, ...left } = shape;
  nothingElse(left);
  const [beside, choice, ...others] = of;
  if (
    unknownKeys !== undefined ||
    choice === undefined ||
    !isChoice(choice) ||
    others.length > 0 ||
    !isDeepStrictEqual(beside, ANY_OBJECT)
  ) {
    return notYetBuilt(at, 'choices', kind);
  }
  return writeBranches(choice, within(at, { step: 'branch', index: 1 }), (branch, place) =>
    takesOnlyObjects(branch)
      ? write(branch, place)
      : notYetBuilt(place, 'choices', 'a branch beside `type: object` may take another type'),
  );
}
