/**
 * The scalar family: strings, numbers, booleans, null, and the values a schema lists.
 */

import type { JsonValue } from '../../../../refusals/judge.js';
import { toDouble } from '../../../exact.js';
import type { ByKind, Constant, Exact } from '../../../model.js';
import { allOf, joined, mapped, notYetBuilt, refuseOthers } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { JsonSchema } from './scope.js';

type Part<K extends keyof ByKind> = NonNullable<ByKind[K]>;

/** A number as a JavaScript value. JSON could say more of them than a double can. */
export function writeExact(value: Exact, at: ModelPlace): Written<JsonValue> {
  const double = toDouble(value);
  return double.ok ? double : notYetBuilt(at, 'numbers', 'no double is this number');
}

export function writeString(part: Part<'string'>, at: ModelPlace): Written<JsonSchema> {
  const { format, ...others } = part === 'any' ? {} : part;
  const refused = refuseOthers(at, 'strings', others);
  if (format === undefined) {
    return mapped(allOf(refused), () => ({}));
  }
  const name: Written<JsonSchema> =
    format.name === 'uri' && format.asserted
      ? { ok: true, value: { format: 'uri' } }
      : notYetBuilt(at, 'formats', format.name);
  return joined(name, allOf(refused), (schema) => schema);
}

export function writeNumber(part: Part<'number'>, at: ModelPlace): Written<JsonSchema> {
  const { most, ...others } = part === 'any' ? {} : part;
  const refused = refuseOthers(at, 'numbers', others);
  if (most === undefined) {
    return mapped(allOf(refused), () => ({}));
  }
  const maximum = most.exclusive
    ? notYetBuilt(at, 'numbers', 'an exclusive bound')
    : writeExact(most.value, at);
  return joined(maximum, allOf(refused), (value) => ({ maximum: value }));
}

/** Listed texts. Their type is stated beside them, for a reader that looks for one. */
export function writeValues(values: readonly Constant[], at: ModelPlace): Written<JsonSchema> {
  if (values.length === 0) {
    return notYetBuilt(at, 'listed values', 'no values');
  }
  const texts = values.map((value): Written<JsonValue> =>
    value.kind === 'string'
      ? { ok: true, value: value.value }
      : notYetBuilt(at, 'listed values', value.kind),
  );
  return mapped(allOf(texts), ([first = null, ...rest]) => ({
    type: 'string',
    ...(rest.length === 0 ? { const: first } : { enum: [first, ...rest] }),
  }));
}
