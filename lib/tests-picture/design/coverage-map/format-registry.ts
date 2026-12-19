/**
 * What becomes of each entry of OpenAPI's registry of formats, which holds every name that
 * JSON Schema Draft 2020-12 defines as well.
 *
 * An entry that says which values it takes is a meaning, and is held on text, on numbers or
 * on both. An entry that does not is only a name: it decides nothing, and is said of a shape.
 */

import type { NumberFormat, StringFormat } from '../types/format.js';

/** Where an entry's meaning is held, or why it has none. */
export type RegistryEntry =
  { readonly text?: StringFormat; readonly number?: NumberFormat } | { readonly onlyAName: string };

export const FORMAT_REGISTRY: Readonly<Record<string, RegistryEntry>> = {
  base64url: { text: { name: 'base64url', whose: 'shared' } },
  binary: { onlyAName: 'any sequence of octets, which it says a JSON text cannot hold' },
  byte: { text: { name: 'base64', whose: 'shared' } },
  char: { text: { name: 'char', whose: 'shared' } },
  commonmark: { onlyAName: 'every text is CommonMark' },
  'date-time-local': { text: { name: 'date-time-local', whose: 'shared' } },
  'date-time': { text: { name: 'date-time', whose: 'shared' } },
  date: { text: { name: 'date', whose: 'shared' } },
  decimal: { onlyAName: '“unspecified precision and range”, and “not interoperable”' },
  decimal128: { text: { name: 'decimal128', whose: 'shared' }, number: { name: 'decimal128' } },
  'double-int': { number: { name: 'double-int' } },
  double: { number: { name: 'double' } },
  duration: { text: { name: 'duration', whose: 'shared' } },
  email: { text: { name: 'email', whose: 'shared' } },
  float: { number: { name: 'float' } },
  hostname: { text: { name: 'hostname', whose: 'shared' } },
  html: { onlyAName: 'it names no document that says which texts are HTML' },
  'http-date': { text: { name: 'http-date', whose: 'shared' } },
  'idn-email': { text: { name: 'idn-email', whose: 'shared' } },
  'idn-hostname': { text: { name: 'idn-hostname', whose: 'shared' } },
  int16: { number: { name: 'int16' } },
  int32: { number: { name: 'int32' } },
  int64: { text: { name: 'int64', whose: 'shared' }, number: { name: 'int64' } },
  int8: { number: { name: 'int8' } },
  'ipv4-cidr': { text: { name: 'ipv4-cidr', whose: 'shared' } },
  ipv4: { text: { name: 'ipv4', whose: 'shared' } },
  'ipv6-cidr': { text: { name: 'ipv6-cidr', whose: 'shared' } },
  ipv6: { text: { name: 'ipv6', whose: 'shared' } },
  'iri-reference': { text: { name: 'iri-reference', whose: 'shared' } },
  iri: { text: { name: 'iri', whose: 'shared' } },
  'json-pointer': { text: { name: 'json-pointer', whose: 'shared' } },
  language: { text: { name: 'language', whose: 'shared' } },
  'media-range': { text: { name: 'media-range', whose: 'shared' } },
  password: { onlyAName: 'a hint to obscure the value' },
  regex: { text: { name: 'regex', whose: 'shared' } },
  'relative-json-pointer': { text: { name: 'relative-json-pointer', whose: 'shared' } },
  'sf-binary': { text: { name: 'sf-binary', whose: 'shared' } },
  'sf-boolean': { text: { name: 'sf-boolean', whose: 'shared' } },
  'sf-decimal': { number: { name: 'sf-decimal' } },
  'sf-integer': { number: { name: 'sf-integer' } },
  'sf-string': { text: { name: 'sf-string', whose: 'shared' } },
  'sf-token': { text: { name: 'sf-token', whose: 'shared' } },
  'time-local': { text: { name: 'time-local', whose: 'shared' } },
  time: { text: { name: 'time', whose: 'shared' } },
  uint16: { number: { name: 'uint16' } },
  uint32: { number: { name: 'uint32' } },
  uint64: { text: { name: 'uint64', whose: 'shared' }, number: { name: 'uint64' } },
  uint8: { number: { name: 'uint8' } },
  unixtime: { text: { name: 'unixtime', whose: 'shared' }, number: { name: 'unixtime' } },
  'uri-reference': { text: { name: 'uri-reference', whose: 'shared' } },
  'uri-template': { text: { name: 'uri-template', whose: 'shared' } },
  uri: { text: { name: 'uri', whose: 'shared' } },
  uuid: { text: { name: 'uuid', whose: 'shared' } },
};
