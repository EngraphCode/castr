/**
 * The two versions of Zod that reading Zod is held to: the oldest it accepts and the one
 * installed. The oldest is a development dependency under the name `zod-4-5`.
 *
 * The two packages' types are unrelated to the compiler, so what a test uses of them is
 * stated here once, and both packages are checked against it.
 */

import * as latest from 'zod';
import * as oldest from 'zod-4-5';

/** A schema or a check: what Zod keeps of it at runtime. */
export interface Part extends Stated {
  readonly _zod: {
    readonly def: object;
    readonly traits: ReadonlySet<string>;
  };
}

/** What has a definition. Zod's type for some checks states that and not their traits. */
export interface Stated {
  readonly _zod: { readonly def: object };
}

/** A schema. */
export interface Schema extends Part {
  readonly _zod: Part['_zod'] & {
    readonly bag: object;
  };
  safeParse(value: unknown): { readonly success: boolean; readonly data?: unknown };
}

/**
 * A schema as a function of Zod gives it, with the methods every schema has. What a method
 * gives back is a schema without them: stated with them, the two types never end, and the
 * compiler runs out of memory.
 */
interface Fresh extends Schema {
  array(): Schema;
  brand(name: string): Schema;
  catch(value: unknown): Schema;
  default(value: unknown): Schema;
  describe(words: string): Schema;
  exactOptional(): Schema;
  meta(words: object): Fresh;
  nonoptional(): Schema;
  nullable(): Schema;
  nullish(): Schema;
  optional(): Schema;
  overwrite(change: (value: unknown) => unknown): Schema;
  pipe(next: Part): Schema;
  prefault(value: unknown): Schema;
  readonly(): Schema;
  refine(test: () => boolean): Schema;
  superRefine(test: () => void): Schema;
  transform(change: (value: unknown) => unknown): Schema;
}

interface Text extends Fresh {
  endsWith(end: string): Text;
  includes(part: string, options?: { readonly position: number }): Text;
  length(count: number): Text;
  lowercase(): Text;
  max(count: number): Text;
  min(count: number, options?: { readonly abort: boolean }): Text;
  normalize(): Text;
  regex(pattern: RegExp): Text;
  startsWith(start: string): Text;
  toLowerCase(): Text;
  toUpperCase(): Text;
  trim(): Text;
  uppercase(): Text;
}

interface Quantity extends Fresh {
  gt(value: number): Quantity;
  gte(value: number): Quantity;
  lt(value: number): Quantity;
  lte(value: number): Quantity;
  multipleOf(value: number): Quantity;
}

interface List extends Fresh {
  length(count: number): List;
  max(count: number): List;
  min(count: number): List;
}

interface Keyed extends Fresh {
  catchall(schema: Part): Schema;
  extend(shape: Fields): Schema;
  partial(): Schema;
}

type Fields = Readonly<Record<string, Part>>;

/** What the tests use of a version of Zod. */
export interface Zod {
  any(): Schema;
  array(element: Part): List;
  base64(): Schema;
  base64url(): Schema;
  bigint(): Schema;
  boolean(): Schema;
  cidrv4(): Schema;
  cidrv6(): Schema;
  codec(
    from: Part,
    to: Part,
    ways: { decode(value: unknown): never; encode(value: unknown): never },
  ): Schema;
  compile(schema: Part): Part;
  creditCard(): Schema;
  cuid(): Schema;
  cuid2(): Schema;
  custom(test: () => boolean): Schema;
  date(): Schema;
  describe(words: string): Stated;
  discriminatedUnion(key: string, options: readonly [Part, ...Part[]]): Schema;
  e164(): Schema;
  email(): Schema;
  emoji(): Schema;
  enum(values: Readonly<Record<string, string | number>>): Fresh;
  file(): Schema;
  float32(): Schema;
  float64(): Schema;
  function(): Part;
  guid(): Schema;
  hash(algorithm: 'md5' | 'sha1' | 'sha256' | 'sha384' | 'sha512', options: HashOptions): Schema;
  hex(): Schema;
  hostname(): Schema;
  instanceof(constructor: DateConstructor): Schema;
  int(): Schema;
  int32(): Schema;
  int64(): Schema;
  intersection(left: Part, right: Part): Schema;
  ipv4(): Schema;
  ipv6(): Schema;
  json(): Schema;
  jwt(): Schema;
  ksuid(): Schema;
  lazy(get: () => Part): Fresh;
  literal(values: readonly (string | number | bigint | null | undefined)[]): Schema;
  looseObject(shape: Fields): Keyed;
  looseRecord(keys: Part, values: Part): Schema;
  mac(): Schema;
  map(keys: Part, values: Part): Schema;
  maxSize(size: number): Stated;
  meta(words: object): Stated;
  mime(types: string[]): Stated;
  minSize(size: number): Stated;
  nan(): Schema;
  nanoid(): Schema;
  never(): Schema;
  nonoptional(inner: Part): Schema;
  null(): Schema;
  nullable(inner: Part): Schema;
  number(): Quantity;
  object(shape: Fields): Keyed;
  optional(inner: Part): Schema;
  partialRecord(keys: Part, values: Part): Schema;
  preprocess(change: (value: unknown) => unknown, next: Part): Schema;
  promise(inner: Part): Schema;
  property(name: string, schema: Part): Stated;
  readonly(inner: Part): Schema;
  record(keys: Part, values: Part): Schema;
  set(values: Part): Schema;
  size(size: number): Stated;
  slugify(): Stated;
  strictObject(shape: Fields): Keyed;
  string(message?: string | { readonly error: () => string }): Text;
  stringFormat(
    name: string,
    test: RegExp | ((value: string) => boolean),
    options?: { readonly abort: boolean },
  ): Schema;
  stringbool(): Schema;
  success(inner: Part): Schema;
  symbol(): Schema;
  templateLiteral(parts: string[]): Schema;
  tuple(items: readonly [Part, ...Part[]], rest?: Part): Schema;
  uint32(): Schema;
  uint64(): Schema;
  ulid(): Schema;
  undefined(): Schema;
  union(options: readonly Part[]): Fresh;
  unknown(): Schema;
  url(options?: { readonly protocol?: RegExp; readonly normalize?: boolean }): Schema;
  uuid(): Schema;
  uuidv4(): Schema;
  uuidv6(): Schema;
  uuidv7(): Schema;
  void(): Schema;
  xid(): Schema;
  xor(options: readonly Part[]): Schema;
  readonly coerce: { number(): Schema; date(): Schema };
  readonly globalRegistry: { get(schema: Part): object | undefined };
  readonly iso: {
    date(): Schema;
    datetime(options?: { readonly offset?: boolean; readonly precision?: number }): Schema;
    duration(): Schema;
    time(): Schema;
  };
}

interface HashOptions {
  readonly enc: 'hex' | 'base64' | 'base64url';
}

/** The oldest version a reader accepts. */
export const OLDEST: Zod = oldest;

/** The version installed. */
export const INSTALLED: Zod = latest;

/** Each version, by the number its schemas carry. */
export const VERSIONS: readonly (readonly [string, Zod])[] = [
  ['4.5.0', OLDEST],
  ['4.6.7', INSTALLED],
];

/** What an object holds at a path of keys, or nothing where a step is missing. */
export function held(value: unknown, ...path: readonly (string | number)[]): unknown {
  let at = value;
  for (const key of path) {
    if (typeof at !== 'object' || at === null) {
      return undefined;
    }
    at = Reflect.get(at, key);
  }
  return at;
}

/** Whether a value is a schema or a check of Zod. */
export function isPart(value: unknown): value is Part {
  return held(value, '_zod', 'traits') instanceof Set && held(value, '_zod', 'def') !== undefined;
}
