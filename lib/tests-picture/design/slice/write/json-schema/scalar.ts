/**
 * The scalar family: strings, numbers, booleans, null, and the values a schema lists.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import { toDouble } from '../../../exact.js';
import type { ByKind, Constant, Exact, NumberPart, StringPart } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import type { StringFormat } from '../../../types/format.js';
import { allOf, joined, mapped, notYetBuilt, refuseOthers } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { JsonSchema } from './scope.js';

type Part<K extends keyof ByKind> = NonNullable<ByKind[K]>;

/** A number as a JavaScript value. JSON could say more of them than a double can. */
export function writeExact(value: Exact, at: ModelPlace): Written<JsonValue> {
  const double = toDouble(value);
  return double.ok ? double : notYetBuilt(at, 'numbers', 'no double is this number');
}

function writeFormat(format: StringFormat, at: ModelPlace): Written<JsonSchema> {
  if (format.name !== 'uri') {
    return notYetBuilt(at, 'formats', format.name);
  }
  const { name, whose: _whose, ...left } = format;
  nothingElse(left);
  return { ok: true, value: { format: name } };
}

export function writeString(part: Part<'string'>, at: ModelPlace): Written<JsonSchema> {
  const { format, length, patterns, ...left }: StringPart = part === 'any' ? {} : part;
  const refused = refuseOthers(at, 'strings', { length, patterns }, left);
  if (format === undefined) {
    return mapped(allOf(refused), () => ({}));
  }
  return joined(writeFormat(format, at), allOf(refused), (schema) => schema);
}

export function writeNumber(part: Part<'number'>, at: ModelPlace): Written<JsonSchema> {
  const { most, whole, least, multipleOf, nearMultipleOf, format, ...left }: NumberPart =
    part === 'any' ? {} : part;
  const refused = refuseOthers(
    at,
    'numbers',
    { whole, least, multipleOf, nearMultipleOf, format },
    left,
  );
  if (most === undefined) {
    return mapped(allOf(refused), () => ({}));
  }
  const { value: bound, exclusive, ...unnamed } = most;
  nothingElse(unnamed);
  const maximum = exclusive
    ? notYetBuilt(at, 'numbers', 'an exclusive bound')
    : writeExact(bound, at);
  return joined(maximum, allOf(refused), (value) => ({ maximum: value }));
}

/** Listed texts. Their type is stated beside them, for a reader that looks for one. */
export function writeValues(values: readonly Constant[], at: ModelPlace): Written<JsonSchema> {
  const texts = values.map((value): Written<JsonValue> => {
    if (value.kind !== 'string') {
      return notYetBuilt(at, 'listed values', value.kind);
    }
    const { kind: _kind, value: text, ...left } = value;
    nothingElse(left);
    return { ok: true, value: text };
  });
  return mapped(allOf(texts), ([first = null, ...rest]) => ({
    type: 'string',
    ...(rest.length === 0 ? { const: first } : { enum: [first, ...rest] }),
  }));
}
