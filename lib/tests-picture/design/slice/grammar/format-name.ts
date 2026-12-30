/**
 * The name of a format, as the `format` of a schema states it.
 */

import type { StringFormat } from '../../types/format.js';

/**
 * Who names each format of a string: JSON Schema Draft 2020-12 (Validation 7.3), and if not it
 * OpenAPI's registry, and if neither Zod. A schema that stands alone means nothing by a name of
 * the registry or of Zod. The names JSON Schema defines are all of strings.
 */
const OF_STRINGS: Readonly<Record<StringFormat['name'], 'JSON Schema' | 'registry' | 'Zod'>> = {
  base64: 'Zod',
  base64url: 'registry',
  char: 'registry',
  'credit-card': 'Zod',
  cuid: 'Zod',
  cuid2: 'Zod',
  'currency-code': 'Zod',
  date: 'JSON Schema',
  'date-time': 'JSON Schema',
  'date-time-local': 'registry',
  decimal128: 'registry',
  duration: 'JSON Schema',
  e164: 'Zod',
  email: 'JSON Schema',
  emoji: 'Zod',
  hash: 'Zod',
  hex: 'Zod',
  hostname: 'JSON Schema',
  'http-date': 'registry',
  iban: 'Zod',
  'idn-email': 'JSON Schema',
  'idn-hostname': 'JSON Schema',
  int64: 'registry',
  ipv4: 'JSON Schema',
  'ipv4-cidr': 'Zod',
  ipv6: 'JSON Schema',
  'ipv6-cidr': 'Zod',
  iri: 'JSON Schema',
  'iri-reference': 'JSON Schema',
  'json-pointer': 'JSON Schema',
  jwt: 'Zod',
  ksuid: 'Zod',
  language: 'registry',
  mac: 'Zod',
  'media-range': 'registry',
  nanoid: 'Zod',
  regex: 'JSON Schema',
  'relative-json-pointer': 'JSON Schema',
  'sf-binary': 'registry',
  'sf-boolean': 'registry',
  'sf-string': 'registry',
  'sf-token': 'registry',
  time: 'JSON Schema',
  'time-local': 'registry',
  uint64: 'registry',
  ulid: 'Zod',
  unixtime: 'registry',
  uri: 'JSON Schema',
  'uri-reference': 'JSON Schema',
  'uri-template': 'JSON Schema',
  url: 'Zod',
  uuid: 'JSON Schema',
  xid: 'Zod',
};

/**
 * Whether a name decides something of a string in every schema that is text: one JSON Schema
 * itself defines, which every source shares.
 */
export function isDefinedByJsonSchema(name: string): boolean {
  return new Map<string, string>(Object.entries(OF_STRINGS)).get(name) === 'JSON Schema';
}
