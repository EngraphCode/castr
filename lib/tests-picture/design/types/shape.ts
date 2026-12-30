/**
 * A shape, and every type that holds shapes and that a shape holds. They are one recursion,
 * so they are one file: first the join of every kind of shape, then the kinds with a body of
 * their own, then what a shape says of each kind of value, then what is said of a shape and
 * changes nothing it accepts. What holds no shape has a file of its own.
 *
 * A new kind of shape is joined by one line of `Shape`, naming its type. A new fact said of a
 * shape is a field of `Said`, or an interface named after its `extends`.
 *
 * No value is `none` and every value is `every`, and neither has a second form: a shape by
 * kind names a kind, and a list of values or of shapes is never empty.
 */

import type { AtLeastOne, HavingOne } from './at-least-one.js';
import type { Constant } from './constant.js';
import type { ContentEncoding } from './content-encoding.js';
import type { Deciding } from './deciding.js';
import type { Edge } from './edge.js';
import type { EntryNames } from './entry-names.js';
import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Noted } from './note.js';
import type { NumberPart } from './number.js';
import type { Pattern } from './pattern.js';
import type { StringPart } from './string.js';
import type { InXml } from './xml.js';

/**
 * A shape of which nothing is said. What is said of one shape is said once, so that no
 * writer chooses between two things said of it.
 */
export type Bare = Exclude<Shape, { readonly kind: 'said' }>;

export type Shape =
  | { readonly kind: 'every' }
  | { readonly kind: 'none' }
  | { readonly kind: 'by-kind'; readonly kinds: HavingOne<ByKind> }
  | { readonly kind: 'values'; readonly values: AtLeastOne<Constant> }
  /**
   * Every branch must accept. `unknownKeys: 'together'` is a Zod intersection: a side
   * that is an object does not refuse or drop a key another side accounts for.
   */
  | { readonly kind: 'all'; readonly of: AtLeastOne<Shape>; readonly unknownKeys?: 'together' }
  | { readonly kind: 'some'; readonly of: AtLeastOne<Shape> }
  | { readonly kind: 'one'; readonly of: AtLeastOne<Shape> }
  | { readonly kind: 'first'; readonly of: AtLeastOne<Shape> }
  | ByKey
  | { readonly kind: 'not'; readonly of: Shape }
  | {
      readonly kind: 'when';
      readonly test: Shape;
      readonly then?: Shape;
      readonly otherwise?: Shape;
    }
  | Template
  | Tested
  | { readonly kind: 'reference'; readonly edge: Edge }
  | { readonly kind: 'reference-in-scope'; readonly anchor: string; readonly edge: Edge }
  | {
      readonly kind: 'rest-of';
      readonly over: Shape;
      readonly keys?: RestShape;
      readonly items?: Shape;
    }
  /**
   * A default: an absent value becomes `value`, checked against `of` first or not. What is
   * said is said of the whole, never of `of`.
   */
  | {
      readonly kind: 'absent-becomes';
      readonly of: Bare;
      readonly value: Constant;
      readonly checked: boolean;
    }
  | { readonly kind: 'said'; readonly said: Said; readonly of: Bare };

/** A branch, and what the key must hold for it. A value that chooses two branches is a fault. */
interface KeyedBranch {
  readonly on: AtLeastOne<Deciding>;
  readonly shape: Shape;
}

/**
 * A choice decided by one key, as Zod's `discriminatedUnion` is. It takes an object and no
 * other value, and looks at the key before any branch: the branch that its value chooses
 * decides alone, and what another would have accepted is never asked.
 *
 * OpenAPI's discriminator is not this. It decides nothing, and is said of a shape.
 */
export interface ByKey {
  readonly kind: 'by-key';
  readonly key: string;
  readonly branches: AtLeastOne<KeyedBranch>;
  /** What is done where the key chooses no branch. */
  readonly otherwise: 'refuse' | 'the first that accepts';
}

/**
 * What `of` produces must be accepted by `by`, as under a check of Zod on a property. `by`
 * sees a default that `of` filled and no key that it dropped. It is a test: it accounts for
 * no key, and what it would produce is not used.
 */
export interface Tested {
  readonly kind: 'tested';
  readonly of: Shape;
  readonly by: Shape;
}

/**
 * One piece: a text as it stands, or the text of a value that a shape accepts, and where it
 * may be left out, of none.
 *
 * A string is its own text; `null`, `true` and `false` are their names; and a number is its
 * digits, with a sign and a point where it has them, and no power of ten. A whole number has
 * no point. A value a shape lists is the one text that JavaScript gives it. An array and an
 * object have no text.
 */
export type Piece =
  | { readonly piece: 'text'; readonly text: string }
  | { readonly piece: 'value'; readonly shape: Shape; readonly presence: 'required' | 'optional' };

/** Any string that can be cut into these pieces, in this order, as Zod's `templateLiteral`. */
export interface Template {
  readonly kind: 'template';
  readonly pieces: AtLeastOne<Piece>;
}

/**
 * What a shape says of each kind of value. A kind that is absent is refused; `any` is
 * accepted with nothing said of it. An object part exists only where the source said
 * something of objects, and that is what Castr's profile reads.
 */
export interface ByKind {
  readonly null?: 'any';
  readonly boolean?: 'any';
  readonly number?: 'any' | NumberPart;
  readonly string?: 'any' | StringPart;
  readonly array?: 'any' | ArrayPart;
  readonly object?: 'any' | ObjectPart;
}

/**
 * What a shape does with a key or an item nothing else accounts for: a shape it must
 * satisfy (`none` closes, `every` opens), or `dropped`, which accepts any and produces none.
 */
export type RestShape = Shape | 'dropped';

export interface Field {
  readonly presence: 'required' | 'optional';
  readonly shape: Shape;
}

/** Each key that a regular expression matches. */
interface KeysByPattern {
  readonly pattern: Pattern;
  readonly shape: Shape;
}

/**
 * Each key that a shape accepts, as a string, as Zod's `looseRecord` and `partialRecord` ask. It
 * is a test of the key. One that states a single regular expression and no more is the same as
 * that expression, and `canonical` makes it so. No key is filled here: where the value of a key
 * has a default, an absent key stays absent.
 */
interface KeysByShape {
  readonly keys: Shape;
  readonly shape: Shape;
}

export type MatchedKeys = KeysByPattern | KeysByShape;

export interface ObjectPart {
  readonly fields?: ReadonlyMap<string, Field>;
  readonly patterns?: readonly MatchedKeys[];
  /**
   * Keys that must be present and have no field: the presence of a field says it of a key
   * that has one, and a key in both is a fault. Naming a key here does not account for it.
   */
  readonly required?: ReadonlySet<string>;
  /** A shape every key must satisfy, as a string. A test. */
  readonly names?: Shape;
  readonly rest: RestShape | 'unstated';
  readonly count?: { readonly least?: bigint; readonly most?: bigint };
}

export interface ArrayPart {
  readonly positions?: readonly Shape[];
  readonly after: Shape | 'unstated';
  /** A test: how many items must satisfy the shape. */
  readonly contains?: { readonly shape: Shape; readonly least: bigint; readonly most?: bigint };
  readonly length?: { readonly least?: bigint; readonly most?: bigint };
  readonly distinct?: true;
}

/** What a source says about a shape without changing what it accepts. */
export interface Said extends InXml, Noted, WithContent {
  readonly title?: string;
  readonly description?: string;
  readonly default?: Constant;
  /**
   * Values its source gives as examples, in its order. A single example is a list of one,
   * and one that is an array is one value, not several.
   */
  readonly examples?: readonly Constant[];
  readonly deprecated?: true;
  /**
   * Keywords that no format in force defines, by name, whether or not the name says so by
   * starting with `x-`. Absent where there are none.
   */
  readonly extensions?: Extensions;
  /**
   * The name of a format that decides nothing of this shape: one no specification of its
   * source defines, as one of OpenAPI's registry in a schema that stands alone, one that is for
   * another kind of value, or one that is only a hint. One that JSON Schema itself defines is a
   * fault where the shape accepts a string, for every source shares those.
   */
  readonly format?: string;
  readonly direction?: 'read-only' | 'write-only';
  readonly discriminator?: Discriminator;
  readonly entryNames?: EntryNames;
  /** What is produced cannot be changed by the program that has it, as Zod's `readonly`. */
  readonly frozen?: true;
}

/** What the content is, once it is decoded. */
interface ContentMedia {
  /** A media type and never a range of them, which `faultsIn` finds. */
  readonly type: MediaRange;
  /**
   * The content read as a value. It is held here because it says nothing where no media type is
   * stated (JSON Schema Validation 8.5). It is a place of its own: no key of the value that
   * holds the string is accounted for by it.
   */
  readonly shape?: Shape;
}

interface StringContent {
  /** Absent, the text is the content. */
  readonly written?: ContentEncoding;
  readonly media?: ContentMedia;
}

interface WithContent {
  /**
   * What a string holds. It is said and never asserted: no string is refused for it, and nothing
   * is decoded (JSON Schema Validation 8.2). Of a value that is no string it says nothing. The
   * encoding and the media type are said together or apart, and are joined to no others.
   */
  readonly content?: HavingOne<StringContent>;
}

/** One schema, by an edge to it. Its source may have written a name or a URI reference. */
type Named = Extract<Shape, { readonly kind: 'reference' }>;

/**
 * Which key tells the schemas of a choice apart, or those built on this one by `allOf`, as
 * OpenAPI's discriminator does. It is a hint for a reader, and never changes whether a value
 * is accepted: a choice that the key decides is `ByKey`.
 *
 * A value that is in no mapping is the name of a schema: that is so of every discriminator,
 * and is not stated here. A mapping that is absent and one that is empty are one value.
 */
export interface Discriminator {
  readonly key: string;
  /** The schema that each value of the key names, where its source says so. */
  readonly mapping: ReadonlyMap<string, Named>;
  /** The schema where the key is absent, or where its value names none. */
  readonly otherwise?: Named;
  readonly extensions: Extensions;
}
