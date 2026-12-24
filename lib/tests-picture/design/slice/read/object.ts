/** Schemas of an object: its named fields, and what it takes under any other key. */

import { EVERY, NONE } from '../../build.js';
import type { Field, ObjectPart, Shape, Step } from '../../model.js';
import type { Keywords } from './keywords.js';
import type { SourceNode } from './source.js';

type Fields = ReadonlyMap<string, Field>;

/** The steps to the object from the shape its schema makes. */
type Within = readonly Step[];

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

function readFields(schema: Keywords, within: Within): Fields | undefined {
  const properties = schema.takeOf('properties', 'object');
  const required = readRequired(schema, properties?.members ?? new Map());
  if (properties === undefined) {
    return undefined;
  }
  const fields = new Map<string, Field>();
  for (const [name, node] of properties.members) {
    const shape = schema.inner(node, ...within, { step: 'field', name });
    if (shape !== undefined) {
      fields.set(name, { presence: required.has(name) ? 'required' : 'optional', shape });
    }
  }
  return fields;
}

/** What the source says of any other key. It may say nothing, and that is kept. */
function readRest(schema: Keywords, within: Within): ObjectPart['rest'] {
  const others = schema.take('additionalProperties');
  if (others === undefined) {
    return 'unstated';
  }
  if (others.kind !== 'boolean') {
    // What is refused leaves no shape here, and its refusal is already given.
    return schema.inner(others, ...within, { step: 'rest' }) ?? 'unstated';
  }
  if (others.value) {
    schema.unbuilt(others, 'objects that take any other key', 'the reader does not read `true`');
  }
  schema.cameFrom(others, ...within, { step: 'rest' });
  return NONE;
}

/** Whether a schema is one of the two that say nothing: `true`, and one with no keyword. */
function refusesNone(schema: SourceNode): boolean {
  return schema.kind === 'boolean'
    ? schema.value
    : schema.kind === 'object' && schema.members.size === 0;
}

function readNames(schema: Keywords, within: Within): Shape | undefined {
  const names = schema.take('propertyNames');
  if (names === undefined || !refusesNone(names)) {
    return names && schema.inner(names, ...within, { step: 'names' });
  }
  schema.cameFrom(names, ...within, { step: 'names' });
  return EVERY;
}

/** A schema with `type: object`. Beside a choice, it is one branch of all its schema says. */
export function readObject(schema: Keywords, ...within: Within): Shape | undefined {
  schema.take('type');
  const fields = readFields(schema, within);
  const rest = readRest(schema, within);
  const names = readNames(schema, within);
  return {
    kind: 'by-kind',
    kinds: { object: { ...(fields && { fields }), ...(names && { names }), rest } },
  };
}
