/**
 * The name of a format, as the `format` of a schema states it.
 */

import type { NumberFormat, StringFormat } from '../../types/format.js';

/**
 * Who names each format of a string: JSON Schema Draft 2020-12 or OpenAPI's registry, or Zod
 * alone. A `format` that only Zod names is of no format in a schema that is text.
 */
const OF_STRINGS: Readonly<Record<StringFormat['name'], 'a schema that is text' | 'Zod alone'>> = {
  base64: 'Zod alone',
  base64url: 'a schema that is text',
  char: 'a schema that is text',
  'credit-card': 'Zod alone',
  cuid: 'Zod alone',
  cuid2: 'Zod alone',
  'currency-code': 'Zod alone',
  date: 'a schema that is text',
  'date-time': 'a schema that is text',
  'date-time-local': 'a schema that is text',
  decimal128: 'a schema that is text',
  duration: 'a schema that is text',
  e164: 'Zod alone',
  email: 'a schema that is text',
  emoji: 'Zod alone',
  hash: 'Zod alone',
  hex: 'Zod alone',
  hostname: 'a schema that is text',
  'http-date': 'a schema that is text',
  iban: 'Zod alone',
  'idn-email': 'a schema that is text',
  'idn-hostname': 'a schema that is text',
  int64: 'a schema that is text',
  ipv4: 'a schema that is text',
  'ipv4-cidr': 'Zod alone',
  ipv6: 'a schema that is text',
  'ipv6-cidr': 'Zod alone',
  iri: 'a schema that is text',
  'iri-reference': 'a schema that is text',
  'json-pointer': 'a schema that is text',
  jwt: 'Zod alone',
  ksuid: 'Zod alone',
  language: 'a schema that is text',
  mac: 'Zod alone',
  'media-range': 'a schema that is text',
  nanoid: 'Zod alone',
  regex: 'a schema that is text',
  'relative-json-pointer': 'a schema that is text',
  'sf-binary': 'a schema that is text',
  'sf-boolean': 'a schema that is text',
  'sf-string': 'a schema that is text',
  'sf-token': 'a schema that is text',
  time: 'a schema that is text',
  'time-local': 'a schema that is text',
  uint64: 'a schema that is text',
  ulid: 'Zod alone',
  unixtime: 'a schema that is text',
  uri: 'a schema that is text',
  'uri-reference': 'a schema that is text',
  'uri-template': 'a schema that is text',
  url: 'Zod alone',
  uuid: 'a schema that is text',
  xid: 'Zod alone',
};

/** Each format of a number that OpenAPI's registry names. */
const OF_NUMBERS: Readonly<Record<NumberFormat['name'], true>> = {
  decimal128: true,
  double: true,
  'double-int': true,
  float: true,
  int8: true,
  int16: true,
  int32: true,
  int64: true,
  'sf-decimal': true,
  'sf-integer': true,
  uint8: true,
  uint16: true,
  uint32: true,
  uint64: true,
  unixtime: true,
};

/** Whether a name decides something of a string, wherever a schema that is text states it. */
export function decidesOfString(name: string): boolean {
  return new Map<string, string>(Object.entries(OF_STRINGS)).get(name) === 'a schema that is text';
}

/** Whether a name decides something of a number. */
export function decidesOfNumber(name: string): boolean {
  return Object.hasOwn(OF_NUMBERS, name);
}
