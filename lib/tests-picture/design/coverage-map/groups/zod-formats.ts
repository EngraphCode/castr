/**
 * Where each of Zod's formats is placed, as the value of the model it is.
 *
 * A format that another specification names with the same meaning is that specification's.
 * A check on part of a text is the regular expression that says it, and a range with no name
 * outside Zod is its bounds, because the model says each of those already.
 */

import { exactOfDouble } from '../../exact.js';
import type { Bound, NumberPart, Pattern, StringPart } from '../../model.js';
import type { StringFormat } from '../../types/format.js';

/** What one of Zod's formats is, or the clause that puts it outside the model. */
export type ZodFormat =
  { readonly text: StringPart } | { readonly number: NumberPart } | { readonly refused: string };

function format(one: StringFormat): ZodFormat {
  return { text: { format: one } };
}

/** With no flag, as Zod writes its own. */
function pattern(source: string): ZodFormat {
  const one: Pattern = { dialect: 'ecma-262', source, flags: [] };
  return { text: { patterns: [one] } };
}

function hash(
  algorithm: Extract<StringFormat, { readonly name: 'hash' }>['algorithm'],
  encoding: Extract<StringFormat, { readonly name: 'hash' }>['encoding'],
): ZodFormat {
  return format({ name: 'hash', whose: 'shared', algorithm, encoding });
}

function between(most: number): ZodFormat {
  const to = (value: number): Bound => ({ value: exactOfDouble(value), exclusive: false });
  return { number: { least: to(-most), most: to(most) } };
}

const OUTSIDE_VALUES: ZodFormat = {
  refused: 'SPEC-P-5, by Appendix A: a `bigint` is not in the value domain',
};

/**
 * Every string, number and bigint format of Zod, by the name Zod gives it. One with choices
 * is here with the choices Zod makes where its caller makes none, or with the plainest.
 */
export const ZOD_FORMATS: Readonly<Record<string, ZodFormat>> = {
  base64: format({ name: 'base64', whose: 'shared' }),
  base64url: format({ name: 'base64url', whose: 'zod' }),
  cidrv4: format({ name: 'ipv4-cidr', whose: 'shared' }),
  cidrv6: format({ name: 'ipv6-cidr', whose: 'shared' }),
  credit_card: format({ name: 'credit-card', whose: 'shared' }),
  cuid: format({ name: 'cuid', whose: 'shared' }),
  cuid2: format({ name: 'cuid2', whose: 'shared' }),
  currency_code: format({ name: 'currency-code', whose: 'shared' }),
  date: format({ name: 'date', whose: 'shared' }),
  datetime: format({ name: 'date-time', whose: 'zod', offset: false, local: false }),
  duration: format({ name: 'duration', whose: 'zod' }),
  e164: format({ name: 'e164', whose: 'shared' }),
  email: format({ name: 'email', whose: 'zod' }),
  emoji: format({ name: 'emoji', whose: 'shared' }),
  // Of the text `.b`: what any text needs so that it stands for itself is a writer's to add.
  ends_with: pattern(String.raw`\.b$`),
  guid: format({ name: 'uuid', whose: 'shared' }),
  hex: format({ name: 'hex', whose: 'shared' }),
  hostname: format({ name: 'hostname', whose: 'shared' }),
  iban: format({ name: 'iban', whose: 'shared' }),
  // Of the text `.b`, at the second place or after it.
  includes: pattern(String.raw`^[\s\S]{1,}\.b`),
  ipv4: format({ name: 'ipv4', whose: 'shared' }),
  ipv6: format({ name: 'ipv6', whose: 'shared' }),
  jwt: format({ name: 'jwt', whose: 'shared' }),
  ksuid: format({ name: 'ksuid', whose: 'shared' }),
  lowercase: pattern('^[^A-Z]*$'),
  mac: format({ name: 'mac', whose: 'shared', delimiter: ':' }),
  md5_base64: hash('md5', 'base64'),
  md5_base64url: hash('md5', 'base64url'),
  md5_hex: hash('md5', 'hex'),
  nanoid: format({ name: 'nanoid', whose: 'shared', length: 21n }),
  regex: pattern('^[ab]+$'),
  sha1_base64: hash('sha1', 'base64'),
  sha1_base64url: hash('sha1', 'base64url'),
  sha1_hex: hash('sha1', 'hex'),
  sha256_base64: hash('sha256', 'base64'),
  sha256_base64url: hash('sha256', 'base64url'),
  sha256_hex: hash('sha256', 'hex'),
  sha384_base64: hash('sha384', 'base64'),
  sha384_base64url: hash('sha384', 'base64url'),
  sha384_hex: hash('sha384', 'hex'),
  sha512_base64: hash('sha512', 'base64'),
  sha512_base64url: hash('sha512', 'base64url'),
  sha512_hex: hash('sha512', 'hex'),
  // Of the text `a.`.
  starts_with: pattern(String.raw`^a\.`),
  time: format({ name: 'time', whose: 'zod' }),
  ulid: format({ name: 'ulid', whose: 'shared' }),
  uppercase: pattern('^[^a-z]*$'),
  url: format({ name: 'url', whose: 'shared' }),
  uuid: format({ name: 'uuid', whose: 'zod' }),
  xid: format({ name: 'xid', whose: 'shared' }),
  float32: between(3.4028234663852886e38),
  float64: between(Number.MAX_VALUE),
  int32: { number: { format: { name: 'int32' } } },
  safeint: { number: { format: { name: 'double-int' } } },
  uint32: { number: { format: { name: 'uint32' } } },
  int64: OUTSIDE_VALUES,
  uint64: OUTSIDE_VALUES,
};
