/**
 * Making shapes so that each keeps its one form, where what it is made of is not known
 * until a program runs: a list that may turn out empty, or a shape that may already have
 * something said of it.
 */

import { isDeepStrictEqual } from 'node:util';

import { NONE } from './build.js';
import type {
  AtLeastOne,
  Bare,
  ByKind,
  Constant,
  DefinitionId,
  Edge,
  HavingOne,
  Shape,
} from './model.js';
import { nothingElse } from './nothing-else.js';
import { answersAsOneOfOne } from './unwrapped.js';
import { saysNode } from './xml-node.js';

/** A shape of which something is said. */
export type Saying = Extract<Shape, { readonly kind: 'said' }>;
type Defaulting = Extract<Shape, { readonly kind: 'absent-becomes' }>;

/**
 * The one definition an edge points at, where it is resolved. Everyone who follows an edge
 * asks here, so that a fact added to what it points at is decided once, for all of them.
 */
export function resolvedIn(target: Edge['target']): DefinitionId | undefined {
  if (target.state !== 'resolved') {
    return undefined;
  }
  const { state: _state, to, ...left } = target;
  nothingElse(left);
  return to;
}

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

/** All of these things said, of which no two are one. */
function together(each: readonly Said[]): Said {
  return each.reduce<Said>((all, one) => ({ ...all, ...one }), {});
}

/**
 * One thing said twice: once where it is the same thing, and otherwise each where it was. How
 * it is said is given as a function, so that the compiler sees the field and what is in it.
 */
function oneOf<Word>(
  say: (word: Word) => Said,
  outer: Word | undefined,
  inner: Word | undefined,
): Joined {
  const stated = (word: Word | undefined): Said => (word === undefined ? {} : say(word));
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
 * directions, formats, discriminators, notes, links, nodes of XML, contents or names of entries
 * are two things said, and neither stands in the place of the other. An encoding is of the media type stated
 * with it, so it is never joined to another schema's.
 */
function joined(outer: Said, inner: Said): Joined {
  const { title, description, default: supplied, examples, ...others } = inner;
  const { deprecated, direction, extensions, format, discriminator, ...further } = others;
  const { note, more, asXml, content, entryNames, frozen, ...left } = further;
  nothingElse(left);
  const each = [
    oneOf((word) => ({ title: word }), outer.title, title),
    oneOf((word) => ({ description: word }), outer.description, description),
    oneOf((word) => ({ default: word }), outer.default, supplied),
    oneOf((word) => ({ direction: word }), outer.direction, direction),
    oneOf((word) => ({ content: word }), outer.content, content),
    extensionsOf(outer.extensions, extensions),
    oneOf((word) => ({ format: word }), outer.format, format),
    oneOf((word) => ({ discriminator: word }), outer.discriminator, discriminator),
    oneOf((word) => ({ note: word }), outer.note, note),
    oneOf((word) => ({ more: word }), outer.more, more),
    oneOf((word) => ({ entryNames: word }), outer.entryNames, entryNames),
    oneOf((word) => ({ frozen: word }), outer.frozen, frozen),
    oneOf((word) => ({ asXml: word }), outer.asXml, asXml),
  ];
  const shown = examples === undefined ? outer.examples : [...(outer.examples ?? []), ...examples];
  const isDeprecated = deprecated ?? outer.deprecated;
  return {
    once: {
      ...together(each.map(({ once }) => once)),
      ...(shown !== undefined && { examples: shown }),
      ...(isDeprecated !== undefined && { deprecated: isDeprecated }),
    },
    left: together(each.map((one) => one.left)),
  };
}

/** The same things said, with a change to the one shape among them: that of a string's content. */
export function withContent(said: Said, change: (shape: Shape) => Shape): Said {
  const { content } = said;
  return content?.media?.shape === undefined
    ? said
    : {
        ...said,
        content: { ...content, media: { ...content.media, shape: change(content.media.shape) } },
      };
}

/**
 * What is said of the one shape a composition is made of, where it is made of one. A branch that
 * says its node of XML says it of itself alone, so nothing is taken out of that one, and nor is
 * it where the composition answers otherwise than its branch.
 */
function saidWithin(shape: Bare): Saying | undefined {
  if (shape.kind !== 'all' || shape.of.length !== 1 || shape.unknownKeys !== undefined) {
    return undefined;
  }
  const [only] = shape.of;
  if (only.kind !== 'said') {
    return saidWithin(only);
  }
  return saysNode(only) || !answersAsOneOfOne(only) ? undefined : only;
}

/**
 * A shape with words said further in: of the one branch of a composition. Of a default they are
 * said of what is in it, for a composition has no answer for an absent value.
 */
function saidFurtherIn(said: Said, of: Bare, say: typeof saying): Bare {
  return of.kind === 'absent-becomes'
    ? { ...of, of: saidFurtherIn(said, of.of, say) }
    : { kind: 'all', of: [say(said, of)] };
}

/** One thing said of a shape of which another is said already. */
function sayingWith(said: Said, already: Saying, say: typeof saying): Shape {
  const { once, left } = joined(said, already.said);
  return Object.keys(left).length === 0
    ? say(once, already.of)
    : { kind: 'said', said: once, of: saidFurtherIn(left, already.of, say) };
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
  return of.kind === 'said' ? sayingWith(said, of, saying) : { kind: 'said', said, of };
}

/**
 * The same, in the one form it has: what is said of the one branch of a composition is joined
 * too. Only a comparison asks for it, for a model keeps each composition its source stated.
 */
export function sayingInOneForm(said: Said, of: Shape): Shape {
  const already = of.kind === 'said' ? undefined : saidWithin(of);
  if (already !== undefined) {
    return sayingWith(said, already, sayingInOneForm);
  }
  return of.kind === 'said' ? sayingWith(said, of, sayingInOneForm) : saying(said, of);
}

/** A default over another shape. What is said of that shape is then said of the default. */
export function defaulting(given: Omit<Defaulting, 'of'>, of: Shape): Shape {
  return of.kind === 'said' ? { ...of, of: { ...given, of: of.of } } : { ...given, of };
}
