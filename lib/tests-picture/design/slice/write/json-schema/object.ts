/**
 * The object family, and the closure of an object where the model states one.
 */

import type { Field, ObjectPart, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { allOf, joined, mapped, notYetBuilt, refuseOthers, within } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { joinKeywords } from './scope.js';
import type { JsonSchema, Scope } from './scope.js';

type Fields = ReadonlyMap<string, Field>;

function writeFields(
  fields: Fields | undefined,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  if (fields === undefined) {
    return { ok: true, value: {} };
  }
  const schemas = [...fields].map(([name, field]) => {
    // Whether the key must be there is written below, for all of them at once.
    const { shape, presence: _presence, ...left } = field;
    nothingElse(left);
    return mapped(
      scope.writeWithin(shape, within(at, { step: 'field', name })),
      (schema) => [name, schema] as const,
    );
  });
  const required = [...fields]
    .filter(([, { presence }]) => presence === 'required')
    .map(([name]) => name);
  return mapped(allOf(schemas), (entries) => ({
    properties: Object.fromEntries(entries),
    ...(required.length > 0 && { required }),
  }));
}

/** What the schema says of a key that no field names. No policy is ever supplied here. */
function writeRest(rest: ObjectPart['rest'], at: ModelPlace, scope: Scope): Written<JsonSchema> {
  if (rest === 'unstated') {
    return scope.accounted || scope.target === 'openapi-3.1'
      ? { ok: true, value: {} }
      : notYetBuilt(at, 'unknown keys', rest);
  }
  if (typeof rest !== 'object') {
    return notYetBuilt(at, 'unknown keys', rest);
  }
  return rest.kind === 'none'
    ? { ok: true, value: { additionalProperties: false } }
    : mapped(scope.writeWithin(rest, within(at, { step: 'rest' })), (schema) => ({
        additionalProperties: schema,
      }));
}

function writeNames(names: Shape | undefined, at: ModelPlace, scope: Scope): Written<JsonSchema> {
  if (names?.kind === 'every') {
    const { kind: _kind, ...left } = names;
    nothingElse(left);
    return { ok: true, value: { propertyNames: {} } };
  }
  return names === undefined
    ? { ok: true, value: {} }
    : mapped(scope.writeWithin(names, within(at, { step: 'names' })), (schema) => ({
        propertyNames: schema,
      }));
}

export function writeObject(
  part: 'any' | ObjectPart,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  if (part === 'any') {
    return notYetBuilt(at, 'objects', 'nothing is said of the keys');
  }
  const { fields, names, rest, patterns, required, count, ...left } = part;
  return joined(
    allOf([
      writeFields(fields, at, scope),
      writeNames(names, at, scope),
      writeRest(rest, at, scope),
    ]),
    allOf(refuseOthers(at, 'objects', { patterns, required, count }, left)),
    (keywords) => joinKeywords(keywords),
  );
}

const APPLIED_BESIDE = ['$ref', 'anyOf', 'oneOf'];

/**
 * A schema with the object it describes closed. `additionalProperties` sees only the keys
 * its own schema names, so where other schemas apply beside it they are closed over
 * together, by `unevaluatedProperties`.
 */
function shut(schema: JsonSchema): JsonSchema {
  const beside = APPLIED_BESIDE.some((keyword) => keyword in schema);
  return beside
    ? { ...schema, unevaluatedProperties: false }
    : { additionalProperties: false, ...schema };
}

/** A shape with everything it leaves over refused: the closure of an object. */
export function writeClosure(
  shape: Extract<Shape, { readonly kind: 'rest-of' }>,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  const { kind: _kind, over, keys, items, ...left } = shape;
  nothingElse(left);
  if (items !== undefined || typeof keys !== 'object' || keys.kind !== 'none') {
    return notYetBuilt(at, 'shapes', 'what another shape leaves over, unless it is refused');
  }
  return mapped(scope.writeAccounted(over, within(at, { step: 'over' })), shut);
}
