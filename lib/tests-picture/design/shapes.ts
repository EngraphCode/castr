/**
 * Making shapes so that each keeps its one form, where what it is made of is not known
 * until a program runs: a list that may turn out empty, or a shape that may already have
 * something said of it.
 */

import { NONE } from './build.js';
import type { AtLeastOne, Bare, ByKind, Constant, HavingOne, Shape } from './model.js';

type Saying = Extract<Shape, { readonly kind: 'said' }>;
type Defaulting = Extract<Shape, { readonly kind: 'absent-becomes' }>;

/** The same list, known to hold something, or nothing where it is empty. */
export function atLeastOne<Member>(list: readonly Member[]): AtLeastOne<Member> | undefined {
  const [first, ...rest] = list;
  return first === undefined ? undefined : [first, ...rest];
}

/** As `map`, of a list that holds something. */
export function eachOf<From, To>(
  [first, ...rest]: AtLeastOne<From>,
  change: (member: From, index: number) => To,
): AtLeastOne<To> {
  return [change(first, 0), ...rest.map((member, index) => change(member, index + 1))];
}

function hasOne(kinds: ByKind): kinds is HavingOne<ByKind> {
  return Object.keys(kinds).length > 0;
}

/** The shape of these kinds of value. Of no kind, it is no value. */
export function ofKinds(kinds: ByKind): Bare {
  return hasOne(kinds) ? { kind: 'by-kind', kinds } : NONE;
}

/** The shape of these values. Of none, it is no value. */
export function ofValues(values: readonly Constant[]): Bare {
  const listed = atLeastOne(values);
  return listed === undefined ? NONE : { kind: 'values', values: listed };
}

/**
 * A shape with these things said of it. Where something is said of it already, it is said
 * with them, and these stand in the place of what it says of the same thing.
 */
export function saying(said: Saying['said'], of: Shape): Shape {
  if (of.kind === 'said') {
    return saying({ ...of.said, ...said }, of.of);
  }
  return Object.keys(said).length === 0 ? of : { kind: 'said', said, of };
}

/** A default over another shape. What is said of that shape is then said of the default. */
export function defaulting(given: Omit<Defaulting, 'of'>, of: Shape): Shape {
  return of.kind === 'said' ? { ...of, of: { ...given, of: of.of } } : { ...given, of };
}
