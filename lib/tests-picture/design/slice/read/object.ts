/** Schemas of an object: its named fields, and whether it takes any other key. */

import type { Field, ObjectPart, Shape } from '../../model.js';
import type { Keywords } from './keywords.js';

type Fields = ReadonlyMap<string, Field>;

/** The keys that must be present. Each must have a schema of its own. */
function readRequired(schema: Keywords, properties: ReadonlyMap<string, unknown>): Set<string> {
  const required = new Set<string>();
  for (const node of schema.takeOf('required', 'array')?.items ?? []) {
    const key = schema.expect(node, 'string');
    if (key !== undefined && !properties.has(key.value)) {
      schema.unbuilt(key, 'required keys with no schema', 'no property has this name');
    }
    if (key !== undefined) {
      required.add(key.value);
    }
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
  if (others?.kind === 'boolean' && !others.value) {
    return { kind: 'none' };
  }
  if (others !== undefined) {
    schema.unbuilt(others, 'objects that take other keys', 'the reader reads only `false` here');
  }
  return 'unstated';
}

/** A schema with `type: object`. */
export function readObject(schema: Keywords): Shape | undefined {
  schema.take('type');
  const fields = readFields(schema);
  const rest = readRest(schema);
  return {
    kind: 'by-kind',
    kinds: { object: fields === undefined ? { rest } : { fields, rest } },
  };
}
