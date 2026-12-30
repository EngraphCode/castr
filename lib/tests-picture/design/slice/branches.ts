/**
 * What can be told of shapes that describe one value together, before anything is closed.
 *
 * An object that states no policy is closed over every key that any shape describing it
 * accounts for. These say when closing one branch of a choice decides as that would. Each
 * is an answer that is certain where it is yes: no means only that it was not seen.
 */

import { isDeepStrictEqual } from 'node:util';

import type { ByKey, ByKind, Constant, Field, ObjectPart, Shape, Tested } from '../model.js';
import { nothingElse } from '../nothing-else.js';
import { resolvedIn } from '../shapes.js';

import { Answers } from './certain.js';
import type { Question } from './certain.js';
import type { Look } from './look.js';

type Choice = Extract<Shape, { readonly kind: 'some' | 'one' }>;

/** Whether the answer to a question is yes so far. */
type IsYes = (question: Question) => boolean;

const NO: Question = { decide: () => false };

/**
 * What is asked of one document's shapes. Each question is asked once for a shape, or for a
 * pair of them, however many ways lead there, and the answer is kept.
 */
class Asked {
  readonly #look: Look;
  readonly #answers = new Answers();
  /** What each shape asked of came to, past its annotations and references. */
  readonly #resolved = new Map<Shape, Shape | undefined>();
  /** Whether each accounts for every key, by what is said of a part that states no policy. */
  readonly #accounts = new Map<boolean, Map<Shape, Question>>();
  readonly #apart = new Map<Shape, Map<Shape, Question>>();

  constructor(look: Look) {
    this.#look = look;
  }

  readonly isYes: IsYes = (question) => this.#answers.isYes(question);

  /** What a shape comes to. Nothing, where its references lead nowhere or round. */
  resolved(shape: Shape): Shape | undefined {
    if (!this.#resolved.has(shape)) {
      this.#resolved.set(shape, this.#follow(shape));
    }
    return this.#resolved.get(shape);
  }

  #follow(from: Shape): Shape | undefined {
    const met = new Set<Shape>();
    let shape: Shape | undefined = from;
    while (shape?.kind === 'said' || shape?.kind === 'reference') {
      if (met.has(shape)) {
        return undefined;
      }
      met.add(shape);
      shape = shape.kind === 'said' ? saidOf(shape) : this.#target(shape);
    }
    return shape;
  }

  #target(shape: Extract<Shape, { readonly kind: 'reference' }>): Shape | undefined {
    const { kind: _kind, edge, ...others } = shape;
    const { target, ...left } = edge;
    nothingElse(others);
    nothingElse(left);
    const to = resolvedIn(target);
    return to && this.#look(to);
  }

  accountsForKeys(shape: Shape, unstated: boolean): Question {
    const is = this.resolved(shape);
    return is === undefined
      ? NO
      : kept(keptIn(this.#accounts, unstated), is, () => ({
          decide: (isYes) =>
            accounts(is, unstated, (one) => isYes(this.accountsForKeys(one, unstated))),
        }));
  }

  areApart(one: Shape, other: Shape): Question {
    const [left, right] = [this.resolved(one), this.resolved(other)];
    return left === undefined || right === undefined
      ? NO
      : kept(keptIn(this.#apart, left), right, () => ({
          decide: (isYes) => apart(left, right, (a, b) => isYes(this.areApart(a, b))),
        }));
  }
}

function kept<K, V>(map: Map<K, V>, key: K, make: () => V): V {
  const found = map.get(key);
  if (found !== undefined) {
    return found;
  }
  const made = make();
  map.set(key, made);
  return made;
}

function keptIn<K, L, V>(map: Map<K, Map<L, V>>, key: K): Map<L, V> {
  return kept(map, key, () => new Map<L, V>());
}

const ASKED = new WeakMap<Look, Asked>();

function askedBy(look: Look): Asked {
  const known = ASKED.get(look);
  if (known !== undefined) {
    return known;
  }
  const asked = new Asked(look);
  ASKED.set(look, asked);
  return asked;
}

/** The shape something is said of. What is said of it refuses no value and names no key. */
function saidOf(shape: Extract<Shape, { readonly kind: 'said' }>): Shape {
  const { kind: _kind, said: _said, of, ...left } = shape;
  nothingElse(left);
  return of;
}

/** The kinds of value a shape by kind speaks of. */
function kindsIn(shape: Extract<Shape, { readonly kind: 'by-kind' }>): ByKind {
  const { kind: _kind, kinds, ...left } = shape;
  nothingElse(left);
  return kinds;
}

/** The values a shape lists. */
function valuesIn(shape: Extract<Shape, { readonly kind: 'values' }>): readonly Constant[] {
  const { kind: _kind, values, ...left } = shape;
  nothingElse(left);
  return values;
}

/** The branches of a choice. */
function branchesOf(choice: Choice): Choice['of'] {
  const { kind: _kind, of, ...left } = choice;
  nothingElse(left);
  return of;
}

/** The branches of a choice decided by a key. A value it accepts, one of them accepts. */
function keyedBranchesOf(choice: ByKey): readonly Shape[] {
  const { kind: _kind, key: _key, branches, otherwise: _otherwise, ...left } = choice;
  nothingElse(left);
  return branches.map((branch) => {
    const { on: _on, shape, ...others } = branch;
    nothingElse(others);
    return shape;
  });
}

/** The shape whose values are tested again. The test only refuses, and accounts for no key. */
function testedIn(shape: Tested): Shape {
  const { kind: _kind, of, by: _by, ...left } = shape;
  nothingElse(left);
  return of;
}

/** The branches that must all accept. How they share unknown keys makes no answer here a yes. */
function partsOf(shape: Extract<Shape, { readonly kind: 'all' }>): Choice['of'] {
  const { kind: _kind, of, unknownKeys: _unknownKeys, ...left } = shape;
  nothingElse(left);
  return of;
}

/** What is said of objects. No other kind of value has a key. */
function objectIn(kinds: ByKind): ByKind['object'] {
  const { object, null: _n, boolean: _b, number: _u, string: _s, array: _a, ...left } = kinds;
  nothingElse(left);
  return object;
}

/**
 * Whether a shape accounts for every key of every object it accepts. One that lists its
 * values has named every key of them. `unstated` is what to say of an object part that
 * states no policy: false as it stands, true where it will be closed or refused.
 */
export function accountsForKeys(shape: Shape, look: Look, unstated: boolean): boolean {
  const asked = askedBy(look);
  return asked.isYes(asked.accountsForKeys(shape, unstated));
}

function accounts(is: Shape, unstated: boolean, branch: (one: Shape) => boolean): boolean {
  switch (is.kind) {
    case 'template': {
      // What it accepts is a text, and no object is one.
      const { kind: _kind, pieces: _pieces, ...left } = is;
      nothingElse(left);
      return true;
    }
    case 'none': {
      const { kind: _kind, ...left } = is;
      nothingElse(left);
      return true;
    }
    case 'values':
      return valuesIn(is).length > 0;
    case 'by-kind':
      return partAccounts(objectIn(kindsIn(is)), unstated);
    case 'all':
      return partsOf(is).some(branch);
    case 'some':
    case 'one':
      return branchesOf(is).every(branch);
    case 'by-key':
      return keyedBranchesOf(is).every(branch);
    case 'tested':
      return branch(testedIn(is));
    // Not seen to: a key may be let through that none of these names.
    case 'every':
    case 'first':
    case 'not':
    case 'when':
    case 'reference':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
    case 'said':
      return false;
  }
}

function partAccounts(part: ByKind['object'], unstated: boolean): boolean {
  if (part === undefined) {
    return true;
  }
  if (part === 'any') {
    return false;
  }
  // Under a policy every key is accounted for or refused, whatever else is said of them.
  const { rest, fields: _f, patterns: _p, required: _r, names: _n, count: _c, ...left } = part;
  nothingElse(left);
  return rest === 'unstated' ? unstated : rest !== 'dropped';
}

/** Whether two shapes inside the ones compared are seen to be apart. */
type Apart = (one: Shape, other: Shape) => boolean;

/** Whether no value is accepted by both of two shapes, by their kinds or a required key. */
function apart(left: Shape, right: Shape, areApart: Apart): boolean {
  const byBranch = branchesApart(left, right, areApart) ?? branchesApart(right, left, areApart);
  if (byBranch !== undefined) {
    return byBranch;
  }
  if (left.kind === 'values') {
    return valuesIn(left).every((value) => refuses(right, value));
  }
  if (right.kind === 'values') {
    return valuesIn(right).every((value) => refuses(left, value));
  }
  return left.kind === 'by-kind' && right.kind === 'by-kind'
    ? kindsApart(kindsIn(left), kindsIn(right), areApart)
    : false;
}

/** The answer where the first shape is made of others; `undefined` where it is not. */
function branchesApart(shape: Shape, other: Shape, areApart: Apart): boolean | undefined {
  const isApart = (branch: Shape): boolean => areApart(branch, other);
  switch (shape.kind) {
    case 'some':
    case 'one':
      return branchesOf(shape).every(isApart);
    case 'by-key':
      return keyedBranchesOf(shape).every(isApart);
    case 'tested':
      return isApart(testedIn(shape));
    case 'all':
      return partsOf(shape).some(isApart);
    case 'every':
    case 'none':
    case 'by-kind':
    case 'values':
    case 'first':
    case 'template':
    case 'not':
    case 'when':
    case 'reference':
    case 'reference-in-scope':
    case 'rest-of':
    case 'absent-becomes':
    case 'said':
      return undefined;
  }
}

/** Whether a shape is seen to refuse a value, by its list of values or the value's kind. */
function refuses(shape: Shape, value: Constant): boolean {
  if (shape.kind === 'values') {
    return !valuesIn(shape).some((one) => isDeepStrictEqual(one, value));
  }
  return shape.kind === 'by-kind' && kindsIn(shape)[value.kind] === undefined;
}

function kindsApart(one: ByKind, other: ByKind, areApart: Apart): boolean {
  const { object: _a, ...rest } = one;
  const { object: _b, ...others } = other;
  const [a, b] = [objectIn(one), objectIn(other)];
  const its = statedKinds(others);
  const isShared = statedKinds(rest).some((kind) => its.includes(kind));
  return !isShared && (a === undefined || b === undefined || objectsApart(a, b, areApart));
}

function statedKinds(kinds: ByKind): readonly string[] {
  return Object.entries(kinds).flatMap(([kind, part]) => (part === undefined ? [] : [kind]));
}

/** The fields an object has. What else is said may refuse more, and so keeps more apart. */
function fieldsOf(part: ObjectPart): ReadonlyMap<string, Field> {
  const { fields, rest: _t, patterns: _p, required: _r, names: _n, count: _c, ...left } = part;
  nothingElse(left);
  return fields ?? new Map<string, Field>();
}

/** The shape of a field whose key must be present. */
function requiredShape({ presence, shape, ...left }: Field): Shape | undefined {
  nothingElse(left);
  return presence === 'required' ? shape : undefined;
}

/** Whether both require a key that can hold no one value in both. */
function objectsApart(
  one: 'any' | ObjectPart,
  other: 'any' | ObjectPart,
  areApart: Apart,
): boolean {
  if (one === 'any' || other === 'any') {
    return false;
  }
  const others = fieldsOf(other);
  return [...fieldsOf(one)].some(([name, field]) => {
    const same = others.get(name);
    const its = requiredShape(field);
    const theirs = same && requiredShape(same);
    return its !== undefined && theirs !== undefined && areApart(its, theirs);
  });
}

/** A branch that accepts no value any other branch accepts, as its source states them. */
export function isToldApart(branch: Shape, others: readonly Shape[], look: Look): boolean {
  const asked = askedBy(look);
  return others.every((other) => asked.isYes(asked.areApart(branch, other)));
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
  const is = askedBy(look).resolved(shape);
  if (is?.kind !== 'by-kind') {
    return undefined;
  }
  const object = objectIn(kindsIn(is));
  if (object === undefined) {
    return { names: new Set(), stated: true };
  }
  if (object === 'any') {
    return undefined;
  }
  // Those others only refuse: naming a key so does not account for it.
  const { rest, patterns, fields, required: _r, names: _n, count: _c, ...left } = object;
  nothingElse(left);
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
      if (isToldApart(branch, [other], look)) {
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
