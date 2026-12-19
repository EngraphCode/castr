/**
 * What can be told of shapes that describe one value together, before anything is closed.
 *
 * An object that states no policy is closed over every key that any shape describing it
 * accounts for. These say when closing one branch of a choice decides as that would. Each
 * is an answer that is certain where it is yes: no means only that it was not seen.
 */

import { isDeepStrictEqual } from 'node:util';

import type { ByKind, Constant, DefinitionId, ObjectPart, Shape } from '../model.js';

/** Finds the shape a reference is to. */
export type Look = (to: DefinitionId) => Shape | undefined;
type Choice = Extract<Shape, { readonly kind: 'some' | 'one' }>;

/**
 * What a shape comes to, past its annotations and references, and how to look further. A
 * definition met on the way is not found again, so that one which holds itself ends.
 */
function resolved(shape: Shape, look: Look): readonly [Shape, Look] | undefined {
  if (shape.kind === 'said') {
    return resolved(shape.of, look);
  }
  if (shape.kind !== 'reference') {
    return [shape, look];
  }
  const { target } = shape.edge;
  const found = target.state === 'resolved' ? look(target.to) : undefined;
  return (
    found &&
    resolved(found, (to) =>
      target.state === 'resolved' && isDeepStrictEqual(to, target.to) ? undefined : look(to),
    )
  );
}

/**
 * Whether a shape accounts for every key of every object it accepts. One that lists its
 * values has named every key of them. `unstated` is what to say of an object part that
 * states no policy: false as it stands, true where it will be closed or refused.
 */
export function accountsForKeys(shape: Shape, look: Look, unstated: boolean): boolean {
  const found = resolved(shape, look);
  if (found === undefined) {
    return false;
  }
  const [is, on] = found;
  const accounts = (one: Shape): boolean => accountsForKeys(one, on, unstated);
  switch (is.kind) {
    case 'none':
    case 'values':
      return true;
    case 'by-kind':
      return partAccounts(is.kinds.object, unstated);
    case 'all':
      return is.of.some(accounts);
    case 'some':
    case 'one':
      return is.of.every(accounts);
    default:
      return false;
  }
}

function partAccounts(part: ByKind['object'], unstated: boolean): boolean {
  if (part === undefined) {
    return true;
  }
  if (part === 'any' || part.rest === 'dropped') {
    return false;
  }
  return part.rest === 'unstated' ? unstated : true;
}

/** Whether no value is accepted by both of two shapes, by their kinds or a required key. */
function areApart(one: Shape, other: Shape, look: Look): boolean {
  const [a, b] = [resolved(one, look), resolved(other, look)];
  if (a === undefined || b === undefined) {
    return false;
  }
  const [[left, onLeft], [right, onRight]] = [a, b];
  const on: Look = (to) => onLeft(to) && onRight(to);
  const byBranch = branchesApart(left, right, on) ?? branchesApart(right, left, on);
  if (byBranch !== undefined) {
    return byBranch;
  }
  if (left.kind === 'values') {
    return left.values.every((value) => refuses(right, value));
  }
  if (right.kind === 'values') {
    return right.values.every((value) => refuses(left, value));
  }
  return left.kind === 'by-kind' && right.kind === 'by-kind'
    ? kindsApart(left.kinds, right.kinds, on)
    : false;
}

/** The answer where the first shape is made of others; `undefined` where it is not. */
function branchesApart(shape: Shape, other: Shape, look: Look): boolean | undefined {
  const apart = (branch: Shape): boolean => areApart(branch, other, look);
  switch (shape.kind) {
    case 'some':
    case 'one':
      return shape.of.every(apart);
    case 'all':
      return shape.of.some(apart);
    default:
      return undefined;
  }
}

/** Whether a shape is seen to refuse a value, by its list of values or the value's kind. */
function refuses(shape: Shape, value: Constant): boolean {
  if (shape.kind === 'values') {
    return !shape.values.some((one) => isDeepStrictEqual(one, value));
  }
  return shape.kind === 'by-kind' && shape.kinds[value.kind] === undefined;
}

function kindsApart(one: ByKind, other: ByKind, look: Look): boolean {
  const { object: a, ...rest } = one;
  const { object: b, ...others } = other;
  const its = statedKinds(others);
  const isShared = statedKinds(rest).some((kind) => its.includes(kind));
  return !isShared && (a === undefined || b === undefined || objectsApart(a, b, look));
}

function statedKinds(kinds: ByKind): readonly string[] {
  return Object.entries(kinds).flatMap(([kind, part]) => (part === undefined ? [] : [kind]));
}

/** Whether both require a key that can hold no one value in both. */
function objectsApart(one: 'any' | ObjectPart, other: 'any' | ObjectPart, look: Look): boolean {
  if (one === 'any' || other === 'any') {
    return false;
  }
  return [...(one.fields ?? [])].some(([name, field]) => {
    const same = other.fields?.get(name);
    return (
      field.presence === 'required' &&
      same?.presence === 'required' &&
      areApart(field.shape, same.shape, look)
    );
  });
}

/** A branch that accepts no value any other branch accepts, as its source states them. */
export function isToldApart(branch: Shape, others: readonly Shape[], look: Look): boolean {
  return others.every((other) => areApart(branch, other, look));
}

interface Keys {
  readonly names: ReadonlySet<string>;
  readonly stated: boolean;
}

/**
 * The only keys a shape can account for, where they are a list of names, and whether its
 * source closes it to the rest. A shape that takes no object accounts for none.
 */
function keysOf(shape: Shape, look: Look): Keys | undefined {
  const [is] = resolved(shape, look) ?? [];
  if (is?.kind !== 'by-kind' || is.kinds.object === 'any') {
    return undefined;
  }
  const { object } = is.kinds;
  if (object === undefined) {
    return { names: new Set(), stated: true };
  }
  const { rest, patterns, fields } = object;
  const isListed = rest === 'unstated' || (rest !== 'dropped' && rest.kind === 'none');
  return isListed && patterns === undefined
    ? { names: new Set(fields?.keys()), stated: rest !== 'unstated' }
    : undefined;
}

function isWithin(names: ReadonlySet<string>, others: ReadonlySet<string>): boolean {
  return [...names].every((name) => others.has(name));
}

/**
 * Whether closing one branch of a choice, as it stands among the others, decides every
 * value as closing the whole choice would.
 *
 * Closing a branch makes it refuse a key only another names. In a choice of any that loses
 * a value two branches account for together, so the keys of one must hold those of the
 * other, or the other must account for every key alone. In a choice of exactly one it
 * also frees the other branch to be the only one, so the branch must hold its keys.
 */
export function canCloseAlone(
  kind: Choice['kind'],
  branch: Shape,
  others: readonly Shape[],
  look: Look,
): boolean {
  const own = keysOf(branch, look);
  return (
    own !== undefined &&
    others.every((other) => {
      if (areApart(branch, other, look)) {
        return true;
      }
      const its = keysOf(other, look);
      const holdsIts = its !== undefined && isWithin(its.names, own.names);
      return kind === 'one'
        ? holdsIts
        : holdsIts ||
            (its !== undefined && isWithin(own.names, its.names)) ||
            accountsForKeys(other, look, false);
    })
  );
}
