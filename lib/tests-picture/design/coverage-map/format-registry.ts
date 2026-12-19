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
  base64url: { text: { name: 'base64url' } },
  binary: { onlyAName: 'any sequence of octets, which it says a JSON text cannot hold' },
  byte: { text: { name: 'base64' } },
  char: { text: { name: 'char' } },
  commonmark: { onlyAName: 'every text is CommonMark' },
  'date-time-local': { text: { name: 'date-time-local' } },
  'date-time': { text: { name: 'date-time' } },
  date: { text: { name: 'date' } },
  decimal: { onlyAName: '“unspecified precision and range”, and “not interoperable”' },
  decimal128: { text: { name: 'decimal128' }, number: { name: 'decimal128' } },
  'double-int': { number: { name: 'double-int' } },
  double: { number: { name: 'double' } },
  duration: { text: { name: 'duration' } },
  email: { text: { name: 'email' } },
  float: { number: { name: 'float' } },
  hostname: { text: { name: 'hostname' } },
  html: { onlyAName: 'it names no document that says which texts are HTML' },
  'http-date': { text: { name: 'http-date' } },
  'idn-email': { text: { name: 'idn-email' } },
  'idn-hostname': { text: { name: 'idn-hostname' } },
  int16: { number: { name: 'int16' } },
  int32: { number: { name: 'int32' } },
  int64: { text: { name: 'int64' }, number: { name: 'int64' } },
  int8: { number: { name: 'int8' } },
  'ipv4-cidr': { text: { name: 'ipv4-cidr' } },
  ipv4: { text: { name: 'ipv4' } },
  'ipv6-cidr': { text: { name: 'ipv6-cidr' } },
  ipv6: { text: { name: 'ipv6' } },
  'iri-reference': { text: { name: 'iri-reference' } },
  iri: { text: { name: 'iri' } },
  'json-pointer': { text: { name: 'json-pointer' } },
  language: { text: { name: 'language' } },
  'media-range': { text: { name: 'media-range' } },
  password: { onlyAName: 'a hint to obscure the value' },
  regex: { text: { name: 'regex' } },
  'relative-json-pointer': { text: { name: 'relative-json-pointer' } },
  'sf-binary': { text: { name: 'sf-binary' } },
  'sf-boolean': { text: { name: 'sf-boolean' } },
  'sf-decimal': { number: { name: 'sf-decimal' } },
  'sf-integer': { number: { name: 'sf-integer' } },
  'sf-string': { text: { name: 'sf-string' } },
  'sf-token': { text: { name: 'sf-token' } },
  'time-local': { text: { name: 'time-local' } },
  time: { text: { name: 'time' } },
  uint16: { number: { name: 'uint16' } },
  uint32: { number: { name: 'uint32' } },
  uint64: { text: { name: 'uint64' }, number: { name: 'uint64' } },
  uint8: { number: { name: 'uint8' } },
  unixtime: { text: { name: 'unixtime' }, number: { name: 'unixtime' } },
  'uri-reference': { text: { name: 'uri-reference' } },
  'uri-template': { text: { name: 'uri-template' } },
  uri: { text: { name: 'uri' } },
  uuid: { text: { name: 'uuid' } },
};
