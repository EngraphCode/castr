/**
 * What tells a shape from a composition of that one shape, though both accept the same values.
 *
 * A composition has no answer for an absent value, which a default does; and a composition
 * settles for itself the keys nothing accounts for, which an object that is a side of a Zod
 * intersection leaves to the intersection, as does a choice or an intersection of such. And a shape may produce other than it is given, which
 * a branch beside it that accepts everything puts back.
 *
 * What a reference leads to is not known here, so it is taken to be any of these.
 */

import type { ObjectPart, RestShape, Shape } from './model.js';

function settlesKeys(rest: RestShape | 'unstated' | undefined): boolean {
  return rest === 'dropped' || (rest !== undefined && rest !== 'unstated' && rest.kind === 'none');
}

function settlesItsKeys(part: 'any' | ObjectPart | undefined): boolean {
  return part !== undefined && part !== 'any' && settlesKeys(part.rest);
}

/** Whether a shape, wherever it stands, answers as a composition of it alone does. */
export function answersAsOneOfOne(shape: Shape): boolean {
  switch (shape.kind) {
    case 'reference':
    case 'reference-in-scope':
    case 'absent-becomes':
      return false;
    case 'said':
    case 'tested':
      return answersAsOneOfOne(shape.of);
    case 'by-kind':
      return !settlesItsKeys(shape.kinds.object);
    case 'by-key':
      return shape.branches.every((branch) => answersAsOneOfOne(branch.shape));
    case 'rest-of':
      return !settlesKeys(shape.keys) && answersAsOneOfOne(shape.over);
    case 'some':
    case 'one':
    case 'first':
      return shape.of.every(answersAsOneOfOne);
    case 'all':
      return shape.unknownKeys === undefined || shape.of.every(answersAsOneOfOne);
    case 'every':
    case 'none':
    case 'values':
    case 'template':
    case 'not':
    case 'when':
      return true;
  }
}

function isOfKind(value: object, ...kinds: readonly Shape['kind'][]): boolean {
  return 'kind' in value && kinds.some((kind) => kind === value.kind);
}

function dropsKeys(value: object): boolean {
  return (
    ('rest' in value && value.rest === 'dropped') || ('keys' in value && value.keys === 'dropped')
  );
}

/** Whether a shape may produce other than it is given, at any depth of the value. */
export function mayProduceAnother(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (isOfKind(value, 'reference', 'reference-in-scope', 'absent-becomes') || dropsKeys(value)) {
    return true;
  }
  const members = value instanceof Map ? [...value.values()] : Object.values(value);
  return members.some(mayProduceAnother);
}
