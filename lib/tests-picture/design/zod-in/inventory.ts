/**
 * Every construct of Zod, and what a reader does with it.
 *
 * A construct is read; or it is refused, by a clause of the specification; or it waits for
 * a clause the specification does not have yet, named by the unit of the plan that writes
 * it; or it makes no schema. `inventory.e2e.test.ts` recomputes each list from Zod's types
 * and from what Zod exports and builds, and fails on a construct with no entry here and on
 * an entry for a construct that is gone.
 *
 * Zod states these lists nowhere whole: its own union of string formats leaves out 19 it
 * defines, and its types leave out two checks it makes.
 */

/** The unit of the plan that writes a missing clause. */
type ClauseUnit = 'ZA1' | 'ZA3' | 'ZA4' | 'ZA5';

/** What a reader does with a construct, and why. */
export type Decision =
  | { readonly is: 'read'; readonly how?: string }
  | { readonly is: 'refused'; readonly why: string }
  | { readonly is: 'waiting'; readonly on: ClauseUnit; readonly why: string }
  | { readonly is: 'no schema' };

export type Inventory = Readonly<Record<string, Decision>>;

const READ: Decision = { is: 'read' };
const BY_FORMAT: Decision = { is: 'read', how: 'by the entry of the format it states' };
const PROVEN: Decision = {
  is: 'read',
  how: 'where the source proves the value is data, for at runtime it may be a function’s',
};
const GIVEN_BACK: Decision = {
  is: 'read',
  how: 'as the schema it gives back, whose definition says what it is',
};
const NO_SCHEMA: Decision = { is: 'no schema' };
/** A trait every schema, check or object has beside the one that says what it is. */
const BESIDE: Decision = { is: 'read', how: 'by the other traits it stands beside' };

const OUTSIDE: Decision = { is: 'refused', why: 'SPEC-P-5: not in the value domain' };
const AUTHOR_CODE: Decision = {
  is: 'refused',
  why: 'SPEC-P-2: a function its author supplied, or a pipe through one',
};
const CHANGES: Decision = {
  is: 'refused',
  why: 'SPEC-P-2: what it produces differs by more than a default or a dropped key',
};
const UNMADE: Decision = {
  is: 'refused',
  why: 'Zod’s types name it and nothing in Zod makes it',
};

const NAMED_FORMAT: Decision = {
  is: 'waiting',
  on: 'ZA3',
  why: 'JSON Schema has a format of this meaning that differs from what Zod tests',
};
const CODED_FORMAT: Decision = {
  is: 'waiting',
  on: 'ZA3',
  why: 'Zod tests it by code, which its pattern does not say whole or is not there to say',
};
const OWN_FORMAT: Decision = {
  is: 'waiting',
  on: 'ZA3',
  why: 'a pattern in its definition may stand beside a function of its author that decides',
};
const LOOSE_RECORD: Decision = {
  is: 'waiting',
  on: 'ZA4',
  why: 'a key its key schema refuses is let through',
};
const NONOPTIONAL: Decision = {
  is: 'waiting',
  on: 'ZA5',
  why: 'it refuses an absence its inner schema allows; Appendix A has no row for it',
};
const PREFAULT: Decision = {
  is: 'waiting',
  on: 'ZA5',
  why: 'Appendix A refuses it as not yet built',
};
const BRAND: Decision = {
  is: 'waiting',
  on: 'ZA5',
  why: 'Appendix A refuses it as not yet built, and it changes no value',
};
const MESSAGE: Decision = {
  is: 'waiting',
  on: 'ZA5',
  why: 'it changes no value; Appendix A has no row for it',
};
const PART_CHECK: Decision = {
  is: 'waiting',
  on: 'ZA5',
  why: 'a schema for a property, with no author’s function; Appendix A has no row for it',
};
const DEFAULT_FUNCTION: Decision = {
  is: 'waiting',
  on: 'ZA1',
  why: 'a default set by a function and not by the method the audit proves',
};
const CLONE: Decision = {
  is: 'waiting',
  on: 'ZA1',
  why: 'it takes a definition its caller wrote, so a default in it is not proven',
};

/** The values a schema’s definition may give for its `type`. */
export const KINDS: Inventory = {
  any: READ,
  array: READ,
  bigint: OUTSIDE,
  boolean: READ,
  catch: CHANGES,
  custom: AUTHOR_CODE,
  date: OUTSIDE,
  default: PROVEN,
  enum: READ,
  file: OUTSIDE,
  function: OUTSIDE,
  int: UNMADE,
  intersection: READ,
  lazy: READ,
  literal: READ,
  map: OUTSIDE,
  nan: OUTSIDE,
  never: READ,
  nonoptional: NONOPTIONAL,
  null: READ,
  nullable: READ,
  number: READ,
  object: READ,
  optional: READ,
  pipe: AUTHOR_CODE,
  prefault: PREFAULT,
  promise: OUTSIDE,
  readonly: READ,
  record: READ,
  set: OUTSIDE,
  string: READ,
  success: CHANGES,
  symbol: OUTSIDE,
  template_literal: READ,
  transform: AUTHOR_CODE,
  tuple: READ,
  undefined: OUTSIDE,
  union: READ,
  unknown: READ,
  void: OUTSIDE,
};

/** The values a check’s definition may give for its `check`. */
export const CHECKS: Inventory = {
  bigint_format: OUTSIDE,
  custom: AUTHOR_CODE,
  describe: READ,
  greater_than: READ,
  length_equals: READ,
  less_than: READ,
  max_length: READ,
  max_size: OUTSIDE,
  meta: READ,
  mime_type: OUTSIDE,
  min_length: READ,
  min_size: OUTSIDE,
  multiple_of: READ,
  number_format: BY_FORMAT,
  overwrite: CHANGES,
  properties: PART_CHECK,
  property: PART_CHECK,
  size_equals: OUTSIDE,
  string_format: BY_FORMAT,
};

/** The string formats, by the `format` a definition states. */
export const STRING_FORMATS: Inventory = {
  base64: CODED_FORMAT,
  base64url: CODED_FORMAT,
  cidrv4: READ,
  cidrv6: CODED_FORMAT,
  credit_card: CODED_FORMAT,
  cuid: READ,
  cuid2: READ,
  currency_code: READ,
  date: NAMED_FORMAT,
  datetime: NAMED_FORMAT,
  duration: NAMED_FORMAT,
  e164: READ,
  email: NAMED_FORMAT,
  emoji: READ,
  ends_with: READ,
  guid: READ,
  hex: READ,
  hostname: NAMED_FORMAT,
  iban: CODED_FORMAT,
  includes: READ,
  ipv4: NAMED_FORMAT,
  ipv6: CODED_FORMAT,
  json_string: UNMADE,
  jwt: CODED_FORMAT,
  ksuid: READ,
  lowercase: READ,
  mac: READ,
  md5_base64: READ,
  md5_base64url: READ,
  md5_hex: READ,
  nanoid: READ,
  regex: READ,
  sha1_base64: READ,
  sha1_base64url: READ,
  sha1_hex: READ,
  sha256_base64: READ,
  sha256_base64url: READ,
  sha256_hex: READ,
  sha384_base64: READ,
  sha384_base64url: READ,
  sha384_hex: READ,
  sha512_base64: READ,
  sha512_base64url: READ,
  sha512_hex: READ,
  starts_with: READ,
  time: NAMED_FORMAT,
  ulid: READ,
  uppercase: READ,
  url: CODED_FORMAT,
  uuid: NAMED_FORMAT,
  xid: READ,
};

/** The number formats and the bigint formats. */
export const NUMBER_FORMATS: Inventory = {
  float32: READ,
  float64: READ,
  int32: READ,
  int64: OUTSIDE,
  safeint: READ,
  uint32: READ,
  uint64: OUTSIDE,
};

/**
 * What `zod` and `zod/mini` export, with the members of `z.iso` and `z.coerce`, save the classes:
 * a schema made by a class is known by its traits.
 */
export const EXPORTS: Inventory = {
  $brand: NO_SCHEMA,
  $input: NO_SCHEMA,
  $output: NO_SCHEMA,
  INVALID: NO_SCHEMA,
  NEVER: NO_SCHEMA,
  TimePrecision: NO_SCHEMA,
  ZodCompileAsyncError: NO_SCHEMA,
  ZodCompileUnsupportedError: NO_SCHEMA,
  ZodFirstPartyTypeKind: NO_SCHEMA,
  ZodIssueCode: NO_SCHEMA,
  _default: DEFAULT_FUNCTION,
  _function: OUTSIDE,
  any: READ,
  array: READ,
  base64: CODED_FORMAT,
  base64url: CODED_FORMAT,
  bigint: OUTSIDE,
  boolean: READ,
  catch: CHANGES,
  catchall: GIVEN_BACK,
  check: AUTHOR_CODE,
  cidrv4: READ,
  cidrv6: CODED_FORMAT,
  clone: CLONE,
  codec: AUTHOR_CODE,
  coerce: CHANGES,
  'coerce.bigint': CHANGES,
  'coerce.boolean': CHANGES,
  'coerce.date': CHANGES,
  'coerce.number': CHANGES,
  'coerce.string': CHANGES,
  compile: GIVEN_BACK,
  config: NO_SCHEMA,
  core: NO_SCHEMA,
  creditCard: CODED_FORMAT,
  cuid: READ,
  cuid2: READ,
  currencyCode: READ,
  custom: AUTHOR_CODE,
  date: OUTSIDE,
  decode: NO_SCHEMA,
  decodeAsync: NO_SCHEMA,
  deepPartial: GIVEN_BACK,
  describe: READ,
  discriminatedUnion: READ,
  e164: READ,
  email: NAMED_FORMAT,
  emoji: READ,
  encode: NO_SCHEMA,
  encodeAsync: NO_SCHEMA,
  endsWith: READ,
  enum: READ,
  exactOptional: READ,
  exactPartial: GIVEN_BACK,
  extend: GIVEN_BACK,
  file: OUTSIDE,
  flattenError: NO_SCHEMA,
  float32: READ,
  float64: READ,
  formatError: NO_SCHEMA,
  fromJSONSchema: GIVEN_BACK,
  function: OUTSIDE,
  getDiscriminatedOption: GIVEN_BACK,
  getErrorMap: NO_SCHEMA,
  globalRegistry: NO_SCHEMA,
  gt: READ,
  gte: READ,
  guid: READ,
  hash: READ,
  hex: READ,
  hostname: NAMED_FORMAT,
  httpUrl: CODED_FORMAT,
  iban: CODED_FORMAT,
  includes: READ,
  input: GIVEN_BACK,
  instanceof: AUTHOR_CODE,
  int: READ,
  int32: READ,
  int64: OUTSIDE,
  intersection: READ,
  invertCodec: AUTHOR_CODE,
  ipv4: NAMED_FORMAT,
  ipv6: CODED_FORMAT,
  iso: NAMED_FORMAT,
  'iso.date': NAMED_FORMAT,
  'iso.datetime': NAMED_FORMAT,
  'iso.duration': NAMED_FORMAT,
  'iso.time': NAMED_FORMAT,
  json: READ,
  jwt: CODED_FORMAT,
  keyof: READ,
  ksuid: READ,
  lazy: READ,
  length: READ,
  literal: READ,
  locales: NO_SCHEMA,
  looseObject: READ,
  looseRecord: LOOSE_RECORD,
  lowercase: READ,
  lt: READ,
  lte: READ,
  mac: READ,
  map: OUTSIDE,
  maxLength: READ,
  maxSize: OUTSIDE,
  maximum: READ,
  memoizer: NO_SCHEMA,
  merge: GIVEN_BACK,
  meta: READ,
  mime: OUTSIDE,
  minLength: READ,
  minSize: OUTSIDE,
  minimum: READ,
  multipleOf: READ,
  nan: OUTSIDE,
  nanoid: READ,
  nativeEnum: READ,
  negative: READ,
  never: READ,
  nonnegative: READ,
  nonoptional: NONOPTIONAL,
  nonpositive: READ,
  normalize: CHANGES,
  null: READ,
  nullable: READ,
  nullish: READ,
  number: READ,
  object: READ,
  omit: GIVEN_BACK,
  optional: READ,
  output: GIVEN_BACK,
  overwrite: CHANGES,
  parse: NO_SCHEMA,
  parseAsync: NO_SCHEMA,
  partial: GIVEN_BACK,
  partialRecord: READ,
  pick: GIVEN_BACK,
  pipe: AUTHOR_CODE,
  positive: READ,
  prefault: PREFAULT,
  preprocess: AUTHOR_CODE,
  prettifyError: NO_SCHEMA,
  promise: OUTSIDE,
  properties: PART_CHECK,
  property: PART_CHECK,
  readonly: READ,
  record: READ,
  refine: AUTHOR_CODE,
  regex: READ,
  regexes: NO_SCHEMA,
  registry: NO_SCHEMA,
  required: GIVEN_BACK,
  safeDecode: NO_SCHEMA,
  safeDecodeAsync: NO_SCHEMA,
  safeEncode: NO_SCHEMA,
  safeEncodeAsync: NO_SCHEMA,
  safeExtend: GIVEN_BACK,
  safeParse: NO_SCHEMA,
  safeParseAsync: NO_SCHEMA,
  set: OUTSIDE,
  setErrorMap: NO_SCHEMA,
  size: OUTSIDE,
  slugify: CHANGES,
  startsWith: READ,
  strictObject: READ,
  string: READ,
  stringFormat: OWN_FORMAT,
  stringbool: AUTHOR_CODE,
  success: CHANGES,
  superRefine: AUTHOR_CODE,
  symbol: OUTSIDE,
  templateLiteral: READ,
  toJSONSchema: NO_SCHEMA,
  toLowerCase: CHANGES,
  toUpperCase: CHANGES,
  toZod: GIVEN_BACK,
  transform: AUTHOR_CODE,
  treeifyError: NO_SCHEMA,
  trim: CHANGES,
  tuple: READ,
  uint32: READ,
  uint64: OUTSIDE,
  ulid: READ,
  undefined: OUTSIDE,
  union: READ,
  unknown: READ,
  uppercase: READ,
  url: CODED_FORMAT,
  util: NO_SCHEMA,
  uuid: NAMED_FORMAT,
  uuidv4: READ,
  uuidv6: READ,
  uuidv7: READ,
  validate: NO_SCHEMA,
  validateAsync: NO_SCHEMA,
  void: OUTSIDE,
  withParser: AUTHOR_CODE,
  xid: READ,
  xor: READ,
};

/** The traits the core, the main module and `zod/mini` each have: `Any` is three of them. */
const SHARED_TRAITS: Inventory = {
  Any: READ,
  Array: READ,
  Base64: CODED_FORMAT,
  Base64URL: CODED_FORMAT,
  BigInt: OUTSIDE,
  BigIntFormat: OUTSIDE,
  Boolean: READ,
  CIDRv4: READ,
  CIDRv6: CODED_FORMAT,
  CUID: READ,
  CUID2: READ,
  Catch: CHANGES,
  Codec: AUTHOR_CODE,
  CreditCard: CODED_FORMAT,
  Custom: AUTHOR_CODE,
  CustomStringFormat: OWN_FORMAT,
  Date: OUTSIDE,
  Default: PROVEN,
  DiscriminatedUnion: READ,
  E164: READ,
  Email: NAMED_FORMAT,
  Emoji: READ,
  Enum: READ,
  ExactOptional: READ,
  File: OUTSIDE,
  Function: OUTSIDE,
  GUID: READ,
  IBAN: CODED_FORMAT,
  IPv4: NAMED_FORMAT,
  IPv6: CODED_FORMAT,
  ISODate: NAMED_FORMAT,
  ISODateTime: NAMED_FORMAT,
  ISODuration: NAMED_FORMAT,
  ISOTime: NAMED_FORMAT,
  Intersection: READ,
  JWT: CODED_FORMAT,
  KSUID: READ,
  Lazy: READ,
  Literal: READ,
  MAC: READ,
  Map: OUTSIDE,
  NaN: OUTSIDE,
  NanoID: READ,
  Never: READ,
  NonOptional: NONOPTIONAL,
  Null: READ,
  Nullable: READ,
  Number: READ,
  NumberFormat: BY_FORMAT,
  Object: READ,
  Optional: READ,
  Pipe: AUTHOR_CODE,
  Prefault: PREFAULT,
  Promise: OUTSIDE,
  Readonly: READ,
  Record: READ,
  Set: OUTSIDE,
  String: READ,
  StringFormat: BY_FORMAT,
  Success: CHANGES,
  Symbol: OUTSIDE,
  TemplateLiteral: READ,
  Transform: AUTHOR_CODE,
  Tuple: READ,
  Type: BESIDE,
  ULID: READ,
  URL: CODED_FORMAT,
  UUID: NAMED_FORMAT,
  Undefined: OUTSIDE,
  Union: READ,
  Unknown: READ,
  Void: OUTSIDE,
  XID: READ,
  Xor: READ,
};

/** The traits of the core alone. */
const CORE_TRAITS: Inventory = {
  Check: BESIDE,
  CheckBigIntFormat: OUTSIDE,
  CheckEndsWith: READ,
  CheckGreaterThan: READ,
  CheckIncludes: READ,
  CheckLengthEquals: READ,
  CheckLessThan: READ,
  CheckLowerCase: READ,
  CheckMaxLength: READ,
  CheckMaxSize: OUTSIDE,
  CheckMimeType: OUTSIDE,
  CheckMinLength: READ,
  CheckMinSize: OUTSIDE,
  CheckMultipleOf: READ,
  CheckNumberFormat: BY_FORMAT,
  CheckOverwrite: CHANGES,
  CheckProperties: PART_CHECK,
  CheckProperty: PART_CHECK,
  CheckRegex: READ,
  CheckSizeEquals: OUTSIDE,
  CheckStartsWith: READ,
  CheckStringFormat: BY_FORMAT,
  CheckUpperCase: READ,
  ObjectJIT: BESIDE,
};

/** The traits the core and the main module have, and `zod/mini` has not. */
const CORE_AND_MAIN_TRAITS: Inventory = {
  Error: NO_SCHEMA,
  Preprocess: AUTHOR_CODE,
};

const prefixed = (prefix: string, traits: Inventory): Inventory =>
  Object.fromEntries(
    Object.entries(traits).map(([name, decision]) => [`${prefix}${name}`, decision]),
  );

/** Every trait a class of Zod carries. A part with any other is none that Zod made. */
export const TRAITS: Inventory = {
  ...prefixed('$Zod', { ...SHARED_TRAITS, ...CORE_TRAITS, ...CORE_AND_MAIN_TRAITS }),
  ...prefixed('Zod', { ...SHARED_TRAITS, ...CORE_AND_MAIN_TRAITS, InstanceOf: AUTHOR_CODE }),
  ...prefixed('ZodMini', SHARED_TRAITS),
  _ZodString: BESIDE,
};

/**
 * What leaves no trace in a definition or its traits. `facts.unit.test.ts` shows that each
 * leaves none, and no list of Zod's can be recomputed to find another. Only the source can
 * tell them.
 */
const UNSEEN: Inventory = {
  'a default given by a function': AUTHOR_CODE,
  'a prefault given by a function': AUTHOR_CODE,
  'a parser put in by withParser': AUTHOR_CODE,
  'a string format with a pattern, tested by a function': AUTHOR_CODE,
  'a `when` of the author’s on a check of Zod’s': AUTHOR_CODE,
  'a brand': BRAND,
  'a message, or a function that gives one': MESSAGE,
};

/** The families, each by its name. */
export const FAMILIES: readonly (readonly [string, Inventory])[] = [
  ['kinds of schema', KINDS],
  ['checks', CHECKS],
  ['string formats', STRING_FORMATS],
  ['number and bigint formats', NUMBER_FORMATS],
  ['exports that are no class', EXPORTS],
  ['traits', TRAITS],
  ['unseen at runtime', UNSEEN],
];
