/**
 * What can be told of shapes that describe one value together, before anything is closed.
 *
 * An object that states no policy is closed over every key that any shape describing it
 * accounts for. These say when closing one branch of a choice decides as that would. Each
 * is an answer that is certain where it is yes: no means only that it was not seen.
 */

import { isDeepStrictEqual } from 'node:util';

import type { ByKind, Constant, ObjectPart, Shape } from '../model.js';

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
      shape = shape.kind === 'said' ? shape.of : this.#target(shape);
    }
    return shape;
  }

  #target({ edge: { target } }: Extract<Shape, { readonly kind: 'reference' }>): Shape | undefined {
    return target.state === 'resolved' ? this.#look(target.to) : undefined;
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
    case 'none':
    case 'values':
      return true;
    case 'by-kind':
      return partAccounts(is.kinds.object, unstated);
    case 'all':
      return is.of.some(branch);
    case 'some':
    case 'one':
      return is.of.every(branch);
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

/** Whether two shapes inside the ones compared are seen to be apart. */
type Apart = (one: Shape, other: Shape) => boolean;

/** Whether no value is accepted by both of two shapes, by their kinds or a required key. */
function apart(left: Shape, right: Shape, areApart: Apart): boolean {
  const byBranch = branchesApart(left, right, areApart) ?? branchesApart(right, left, areApart);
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
    ? kindsApart(left.kinds, right.kinds, areApart)
    : false;
}

/** The answer where the first shape is made of others; `undefined` where it is not. */
function branchesApart(shape: Shape, other: Shape, areApart: Apart): boolean | undefined {
  const isApart = (branch: Shape): boolean => areApart(branch, other);
  switch (shape.kind) {
    case 'some':
    case 'one':
      return shape.of.every(isApart);
    case 'all':
      return shape.of.some(isApart);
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

function kindsApart(one: ByKind, other: ByKind, areApart: Apart): boolean {
  const { object: a, ...rest } = one;
  const { object: b, ...others } = other;
  const its = statedKinds(others);
  const isShared = statedKinds(rest).some((kind) => its.includes(kind));
  return !isShared && (a === undefined || b === undefined || objectsApart(a, b, areApart));
}

function statedKinds(kinds: ByKind): readonly string[] {
  return Object.entries(kinds).flatMap(([kind, part]) => (part === undefined ? [] : [kind]));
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
  return [...(one.fields ?? [])].some(([name, field]) => {
    const same = other.fields?.get(name);
    return (
      field.presence === 'required' &&
      same?.presence === 'required' &&
      areApart(field.shape, same.shape)
    );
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
