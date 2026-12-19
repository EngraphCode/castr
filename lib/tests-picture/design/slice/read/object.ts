/** Schemas of an object: its named fields, and what it takes under any other key. */

import { NONE } from '../../build.js';
import type { Field, ObjectPart, Shape } from '../../model.js';
import type { Keywords } from './keywords.js';

type Fields = ReadonlyMap<string, Field>;

/**
 * The keys that must be present. Each must have a schema of its own, and is stated once:
 * "Elements of this array, if any, MUST be strings, and MUST be unique" (JSON Schema
 * Validation, section 6.5.3).
 */
function readRequired(schema: Keywords, properties: ReadonlyMap<string, unknown>): Set<string> {
  const required = new Set<string>();
  for (const node of schema.takeOf('required', 'array')?.items ?? []) {
    const key = schema.expect(node, 'string');
    if (key === undefined) {
      continue;
    }
    if (required.has(key.value)) {
      schema.invalid(key, 'a key is required that is required before it');
    } else if (!properties.has(key.value)) {
      schema.unbuilt(key, 'required keys with no schema', 'no property has this name');
    }
    required.add(key.value);
  }
  return required;
}

function readFields(schema: Keywords): Fields | undefined {
  const properties = schema.takeOf('properties', 'object');
  const required = readRequired(schema, properties?.members ?? new Map());
  if (properties === undefined) {
    return undefined;
  }
  const fields = new Map<string, Field>();
  for (const [name, node] of properties.members) {
    const shape = schema.reading.schema(node);
    if (shape !== undefined) {
      fields.set(name, { presence: required.has(name) ? 'required' : 'optional', shape });
    }
  }
  return fields;
}

/** What the source says of any other key. It may say nothing, and that is kept. */
function readRest(schema: Keywords): ObjectPart['rest'] {
  const others = schema.take('additionalProperties');
  if (others === undefined) {
    return 'unstated';
  }
  if (others.kind !== 'boolean') {
    // What is refused leaves no shape here, and its refusal is already given.
    return schema.reading.schema(others) ?? 'unstated';
  }
  if (others.value) {
    schema.unbuilt(others, 'objects that take any other key', 'the reader does not read `true`');
  }
  return NONE;
}

function readNames(schema: Keywords): Shape | undefined {
  const names = schema.take('propertyNames');
  return names && schema.reading.schema(names);
}

/** A schema with `type: object`. */
export function readObject(schema: Keywords): Shape | undefined {
  schema.take('type');
  const fields = readFields(schema);
  const rest = readRest(schema);
  const names = readNames(schema);
  return {
    kind: 'by-kind',
    kinds: { object: { ...(fields && { fields }), ...(names && { names }), rest } },
  };
}
