/**
 * Making shapes so that each keeps its one form, where what it is made of is not known
 * until a program runs: a list that may turn out empty, or a shape that may already have
 * something said of it.
 */

import { isDeepStrictEqual } from 'node:util';

import { NONE } from './build.js';
import type { AtLeastOne, Bare, ByKind, Constant, HavingOne, Shape } from './model.js';
import { nothingElse } from './nothing-else.js';
import { saysNode } from './xml-node.js';

/** A shape of which something is said. */
export type Saying = Extract<Shape, { readonly kind: 'said' }>;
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

type Said = Saying['said'];
type Extensions = NonNullable<Said['extensions']>;

/** What is said at one place by two schemas: said once, and what cannot be, left where it was. */
interface Joined {
  readonly once: Said;
  readonly left: Said;
}

/** One thing said twice: once where it is the same thing, and otherwise each where it was. */
function oneOf<Name extends keyof Said>(name: Name, outer: Said[Name], inner: Said[Name]): Joined {
  const stated = (value: Said[Name]): Said => (value === undefined ? {} : { [name]: value });
  if (outer === undefined || inner === undefined || isDeepStrictEqual(outer, inner)) {
    return { once: stated(outer ?? inner), left: {} };
  }
  return { once: stated(outer), left: stated(inner) };
}

/** Keywords no format defines, each a thing of its own: a name said twice may have two values. */
function extensionsOf(outer: Extensions = new Map(), inner: Extensions = new Map()): Joined {
  const stated = (extensions: Extensions): Said => (extensions.size === 0 ? {} : { extensions });
  const apart = [...inner].filter(
    ([name, value]) => outer.has(name) && !isDeepStrictEqual(outer.get(name), value),
  );
  return { once: stated(new Map([...inner, ...outer])), left: stated(new Map(apart)) };
}

/**
 * What two schemas applied to one value say of it, where no reference is between them. JSON
 * Schema collects both. Examples are gathered into one list, the outer first (Validation 9.5),
 * and a place is deprecated if either says so (9.3). Two titles, descriptions, defaults,
 * directions, formats, discriminators, notes, links or nodes of XML are two things said, and neither stands in the place
 * of the other.
 */
function joined(outer: Said, inner: Said): Joined {
  const { title, description, default: supplied, examples, ...others } = inner;
  const { deprecated, direction, extensions, format, discriminator, note, more, asXml, ...left } =
    others;
  nothingElse(left);
  const each = [
    oneOf('title', outer.title, title),
    oneOf('description', outer.description, description),
    oneOf('default', outer.default, supplied),
    oneOf('direction', outer.direction, direction),
    extensionsOf(outer.extensions, extensions),
    oneOf('format', outer.format, format),
    oneOf('discriminator', outer.discriminator, discriminator),
    oneOf('note', outer.note, note),
    oneOf('more', outer.more, more),
    oneOf('asXml', outer.asXml, asXml),
  ];
  const shown = examples === undefined ? outer.examples : [...(outer.examples ?? []), ...examples];
  return {
    once: Object.assign(
      {},
      ...each.map(({ once }) => once),
      shown && { examples: shown },
      (deprecated ?? outer.deprecated) && { deprecated: true },
    ),
    left: Object.assign({}, ...each.map((one) => one.left)),
  };
}

/**
 * What is said of the one shape a composition is made of, where it is made of one. A branch that
 * says its node of XML says it of itself alone, so nothing is taken out of that one.
 */
function saidWithin(shape: Bare): Saying | undefined {
  if (shape.kind !== 'all' || shape.of.length !== 1 || shape.unknownKeys !== undefined) {
    return undefined;
  }
  const [only] = shape.of;
  if (only.kind !== 'said') {
    return saidWithin(only);
  }
  return saysNode(only) ? undefined : only;
}

/** One thing said of a shape of which another is said already. */
function sayingWith(said: Said, already: Saying): Shape {
  const { once, left } = joined(said, already.said);
  return Object.keys(left).length === 0
    ? saying(once, already.of)
    : { kind: 'said', said: once, of: { kind: 'all', of: [saying(left, already.of)] } };
}

/**
 * A shape with these things said of it. Where something is said of it already, the two are
 * joined, and a thing said twice and differently is kept further in: the shape is then the one
 * branch of a composition, so that nothing is said straight of what is already said.
 *
 * In Zod the last words replace the others of their name (`.meta` after `.meta`). That is
 * settled in Zod, whose registry gives the words that are left, and not here.
 *
 * A list of none of the keywords no format defines says nothing.
 */
export function saying(said: Said, of: Shape): Shape {
  const { extensions, ...others } = said;
  if (extensions?.size === 0) {
    return saying(others, of);
  }
  if (Object.keys(said).length === 0) {
    return of;
  }
  if (of.kind === 'said') {
    return sayingWith(said, of);
  }
  const already = saidWithin(of);
  return already === undefined ? { kind: 'said', said, of } : sayingWith(said, already);
}

/** A default over another shape. What is said of that shape is then said of the default. */
export function defaulting(given: Omit<Defaulting, 'of'>, of: Shape): Shape {
  return of.kind === 'said' ? { ...of, of: { ...given, of: of.of } } : { ...given, of };
}
