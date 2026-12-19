/**
 * The canonical rules of the prototype: one meaning written two ways becomes one value.
 *
 * Each rule leaves unchanged, wherever the shape stands, what is accepted, what is
 * produced, which keys and items are accounted for at each place, and whether an object
 * part that describes a value accepted it. The rules do not claim that any two shapes
 * accepting the same values become one value.
 *
 * A key that must be present is said once: by its field where it has one.
 */

import { isDeepStrictEqual } from 'node:util';

import { EVERY, NONE, ANY } from './build.js';
import type { ArrayPart, ByKind, Field, ObjectPart, RestShape, Shape } from './model.js';
import { nothingElse } from './nothing-else.js';

import { atLeastOne, defaulting, eachOf, ofKinds, saying } from './shapes.js';

const KINDS = ['null', 'boolean', 'number', 'string', 'array', 'object'] as const;

function rest(shape: RestShape | 'unstated'): RestShape | 'unstated' {
  return shape === 'dropped' || shape === 'unstated' ? shape : canonical(shape);
}

function field({ presence, shape, ...left }: Field, isRequired: boolean): Field {
  nothingElse(left);
  return { presence: isRequired ? 'required' : presence, shape: canonical(shape) };
}

function objectPart(part: ObjectPart): ObjectPart {
  const { fields, patterns, required, names, rest: others, count, ...left } = part;
  nothingElse(left);
  const apart = new Set([...(required ?? [])].filter((key) => fields?.has(key) !== true));
  return {
    ...(count === undefined ? {} : { count }),
    ...(apart.size === 0 ? {} : { required: apart }),
    ...(fields === undefined
      ? {}
      : {
          fields: new Map(
            [...fields].map(([name, one]) => [name, field(one, required?.has(name) === true)]),
          ),
        }),
    ...(patterns === undefined
      ? {}
      : { patterns: patterns.map((one) => ({ ...one, shape: canonical(one.shape) })) }),
    ...(names === undefined ? {} : { names: canonical(names) }),
    rest: rest(others),
  };
}

function arrayPart(part: ArrayPart): ArrayPart | 'any' {
  const { positions, after, contains, length, distinct, ...left } = part;
  nothingElse(left);
  const made: ArrayPart = {
    ...(length === undefined ? {} : { length }),
    ...(distinct === undefined ? {} : { distinct }),
    ...(positions === undefined ? {} : { positions: positions.map((one) => canonical(one)) }),
    ...(contains === undefined
      ? {}
      : { contains: { ...contains, shape: canonical(contains.shape) } }),
    after: after === 'unstated' ? 'unstated' : canonical(after),
  };
  // An array part that constrains nothing and accounts for nothing says nothing.
  return isDeepStrictEqual(made, { after: 'unstated' }) ? 'any' : made;
}

function scalarPart<Part extends object>(part: 'any' | Part): 'any' | Part {
  return part === 'any' || Object.keys(part).length === 0 ? 'any' : part;
}

function byKind(kinds: ByKind): Shape {
  const { null: _null, boolean: _boolean, number, string, array, object, ...left } = kinds;
  nothingElse(left);
  const made: ByKind = {
    ...kinds,
    ...(number === undefined ? {} : { number: scalarPart(number) }),
    ...(string === undefined ? {} : { string: scalarPart(string) }),
    ...(array === undefined || array === 'any' ? {} : { array: arrayPart(array) }),
    ...(object === undefined || object === 'any' ? {} : { object: objectPart(object) }),
  };
  return KINDS.every((kind) => made[kind] === 'any') ? EVERY : ofKinds(made);
}

function all(shape: Extract<Shape, { kind: 'all' }>): Shape {
  const { kind: _kind, of: stated, unknownKeys, ...left } = shape;
  nothingElse(left);
  const branches = stated
    .map((branch) => canonical(branch))
    .flatMap((branch) =>
      branch.kind === 'all' && branch.unknownKeys === unknownKeys ? branch.of : [branch],
    )
    .filter((branch) => branch.kind !== 'every');
  const of = atLeastOne(branches);
  if (of === undefined) {
    return EVERY;
  }
  return of.length === 1 ? of[0] : { ...shape, of };
}

function disjointKinds(branches: readonly Shape[]): ByKind | undefined {
  let merged: ByKind = {};
  for (const branch of branches) {
    if (
      branch.kind !== 'by-kind' ||
      KINDS.some((kind) => branch.kinds[kind] !== undefined && merged[kind] !== undefined)
    ) {
      return undefined;
    }
    merged = { ...merged, ...branch.kinds };
  }
  return merged;
}

function choice(shape: Extract<Shape, { kind: 'some' | 'one' | 'first' }>): Shape {
  const { kind, of, ...left } = shape;
  nothingElse(left);
  const branches = eachOf(of, canonical);
  if (branches.length === 1) {
    return branches[0];
  }
  const merged = kind === 'first' ? undefined : disjointKinds(branches);
  return merged === undefined ? { kind, of: branches } : byKind(merged);
}

/** What a shape says by kind, where it is of that form. */
function kindsOf(shape: Shape): ByKind | undefined {
  if (shape.kind === 'every') {
    return ANY;
  }
  return shape.kind === 'by-kind' ? shape.kinds : undefined;
}

/** A closure over keys, folded into the object part it closes where that changes nothing. */
function foldKeys(over: Shape, keys: RestShape): Shape | undefined {
  const kinds = kindsOf(over);
  if (kinds === undefined) {
    return undefined;
  }
  const part = kinds.object;
  if (part === undefined || (part !== 'any' && part.rest !== 'unstated')) {
    return over;
  }
  const object: ObjectPart = part === 'any' ? { rest: keys } : { ...part, rest: keys };
  return { kind: 'by-kind', kinds: { ...kinds, object } };
}

/** The same for items, only where the array part has no `contains`. */
function foldItems(over: Shape, items: Shape): Shape | undefined {
  const kinds = kindsOf(over);
  if (kinds === undefined) {
    return undefined;
  }
  const part = kinds.array;
  if (part === undefined) {
    return over;
  }
  if (part !== 'any' && part.contains !== undefined) {
    return undefined;
  }
  if (part !== 'any' && part.after !== 'unstated') {
    return over;
  }
  const array: ArrayPart = part === 'any' ? { after: items } : { ...part, after: items };
  return { kind: 'by-kind', kinds: { ...kinds, array } };
}

function restOf(shape: Extract<Shape, { kind: 'rest-of' }>): Shape {
  const { kind: _kind, over: _over, keys: _keys, items: _items, ...left } = shape;
  nothingElse(left);
  let over = canonical(shape.over);
  let keys =
    shape.keys === undefined || shape.keys === 'dropped' ? shape.keys : canonical(shape.keys);
  let items = shape.items === undefined ? undefined : canonical(shape.items);
  const withKeys = keys === undefined ? undefined : foldKeys(over, keys);
  if (withKeys !== undefined) {
    over = withKeys;
    keys = undefined;
  }
  const withItems = items === undefined ? undefined : foldItems(over, items);
  if (withItems !== undefined) {
    over = withItems;
    items = undefined;
  }
  if (keys === undefined && items === undefined) {
    return over;
  }
  return {
    kind: 'rest-of',
    over,
    ...(keys === undefined ? {} : { keys }),
    ...(items === undefined ? {} : { items }),
  };
}

function negation(of: Shape): Shape {
  if (of.kind === 'every') {
    return NONE;
  }
  return of.kind === 'none' ? EVERY : { kind: 'not', of };
}

/**
 * The canonical form of a shape.
 */
export function canonical(shape: Shape): Shape {
  switch (shape.kind) {
    case 'by-kind':
      return byKind(shape.kinds);
    case 'all':
      return all(shape);
    case 'some':
    case 'one':
    case 'first':
      return choice(shape);
    case 'not':
      return negation(canonical(shape.of));
    case 'when':
      return {
        kind: 'when',
        test: canonical(shape.test),
        ...(shape.then === undefined ? {} : { then: canonical(shape.then) }),
        ...(shape.otherwise === undefined ? {} : { otherwise: canonical(shape.otherwise) }),
      };
    case 'rest-of':
      return restOf(shape);
    case 'absent-becomes':
      return defaulting(shape, canonical(shape.of));
    case 'said':
      return saying(shape.said, canonical(shape.of));
    case 'every':
    case 'none':
    case 'values':
    case 'reference':
    case 'reference-in-scope':
      return shape;
  }
}
