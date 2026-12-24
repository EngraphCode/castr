/**
 * What a named format means, for text and for numbers.
 *
 * Each member is one meaning, and only formats that decide something are here: a name that
 * decides nothing of a shape is said of it (`Said.format`). A name is shared by every
 * specification that gives it one meaning. Where two specifications give one name two
 * meanings, the one that is not the plain meaning says whose it is. That tells meanings
 * apart and never where a value was read. Every member says it, `shared` for the plain meaning,
 * so that a member's own fields are taken with no other.
 */

import type { Pattern } from './pattern.js';

/** The meanings a name says whole, with nothing else to choose. */
type PlainFormat =
  | 'base64'
  | 'base64url'
  | 'char'
  | 'credit-card'
  | 'cuid'
  | 'cuid2'
  | 'currency-code'
  | 'date'
  | 'date-time'
  | 'date-time-local'
  | 'decimal128'
  | 'duration'
  | 'e164'
  | 'email'
  | 'emoji'
  | 'hex'
  | 'hostname'
  | 'http-date'
  | 'iban'
  | 'idn-email'
  | 'idn-hostname'
  | 'int64'
  | 'ipv4'
  | 'ipv4-cidr'
  | 'ipv6'
  | 'ipv6-cidr'
  | 'iri'
  | 'iri-reference'
  | 'json-pointer'
  | 'ksuid'
  | 'language'
  | 'media-range'
  | 'regex'
  | 'relative-json-pointer'
  | 'sf-binary'
  | 'sf-boolean'
  | 'sf-string'
  | 'sf-token'
  | 'time'
  | 'time-local'
  | 'uint64'
  | 'ulid'
  | 'unixtime'
  | 'uri'
  | 'uri-reference'
  | 'uri-template'
  | 'uuid'
  | 'xid';

/**
 * How finely a time is told: to the minute, or to the second with exactly so many digits
 * after it. Where it is absent, any number of digits may follow the seconds.
 */
type Precision = 'minute' | bigint;

/** The formats of Zod that may be tested by a regular expression given in place of Zod's own. */
export type PatternedFormat =
  'cuid' | 'cuid2' | 'duration' | 'e164' | 'email' | 'emoji' | 'ksuid' | 'ulid' | 'xid';

/**
 * What a text is. The plain meaning of a name is that of JSON Schema Draft 2020-12 where
 * that defines it, then that of OpenAPI's registry of formats, then Zod's.
 */
export type StringFormat =
  | { readonly name: PlainFormat; readonly whose: 'shared' }
  /** RFC 5322 and RFC 1034, where the later draft has RFC 5321 and RFC 1123. */
  | { readonly name: 'email' | 'hostname'; readonly whose: 'draft-07' }
  /** Stricter than the plain meaning, or looser, or both. */
  | { readonly name: 'email' | 'duration' | 'base64url'; readonly whose: 'zod' }
  /**
   * The name with a regular expression that alone decides, as `z.email({ pattern })`. The name
   * refuses nothing. It is kept because what Zod writes of the schema states both.
   */
  | { readonly name: PatternedFormat; readonly whose: 'zod'; readonly pattern: Pattern }
  | {
      readonly name: 'date-time';
      readonly whose: 'zod';
      readonly precision?: Precision;
      /** Whether an offset may stand in the place of `Z`. */
      readonly offset: boolean;
      /** Whether it may have neither. */
      readonly local: boolean;
    }
  /** A time of day with no zone, whose seconds may be left out. */
  | { readonly name: 'time'; readonly whose: 'zod'; readonly precision?: Precision }
  /** An identifier of RFC 9562, of a version it defines, or of this one alone. */
  | {
      readonly name: 'uuid';
      readonly whose: 'zod';
      readonly version?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
    }
  /** An address the WHATWG URL Standard parses, which is not a `uri`. */
  | {
      readonly name: 'url';
      readonly whose: 'shared';
      readonly hostname?: Pattern;
      readonly protocol?: Pattern;
    }
  | { readonly name: 'nanoid'; readonly whose: 'shared'; readonly length: bigint }
  | { readonly name: 'mac'; readonly whose: 'shared'; readonly delimiter: string }
  /** A JSON Web Token, signed by this algorithm where one is named. */
  | { readonly name: 'jwt'; readonly whose: 'shared'; readonly algorithm?: string }
  | {
      readonly name: 'hash';
      readonly whose: 'shared';
      readonly algorithm: 'md5' | 'sha1' | 'sha256' | 'sha384' | 'sha512';
      readonly encoding: 'hex' | 'base64' | 'base64url';
    };

/**
 * What a number is. Most are a range of whole numbers, which `number-formats.ts` gives. A
 * range that has no name in any specification but Zod's is held as its bounds.
 */
export interface NumberFormat {
  readonly name:
    | 'decimal128'
    | 'double'
    | 'double-int'
    | 'float'
    | 'int8'
    | 'int16'
    | 'int32'
    | 'int64'
    | 'sf-decimal'
    | 'sf-integer'
    | 'uint8'
    | 'uint16'
    | 'uint32'
    | 'uint64'
    | 'unixtime';
}
