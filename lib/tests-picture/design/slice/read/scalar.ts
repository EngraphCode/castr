/** Schemas of one text: any, or one of those listed. Every other scalar is refused. */

import type { Constant, Shape } from '../../model.js';
import type { Keywords } from './keywords.js';
import type { SourceNode } from './source.js';

const TYPES: ReadonlySet<string> = new Set([
  'null',
  'boolean',
  'object',
  'array',
  'number',
  'string',
  'integer',
]);

function refuseType(schema: Keywords, type: SourceNode | undefined): undefined {
  if (type === undefined) {
    return schema.unbuilt(schema.node, 'schemas with no type', 'the schema states no type');
  }
  if (type.kind === 'array') {
    return schema.unbuilt(type, 'lists of types', 'the schema states a list of types');
  }
  if (type.kind === 'string' && TYPES.has(type.value)) {
    return schema.unbuilt(type, `the type ${type.value}`, 'the reader does not read this type');
  }
  return schema.invalid(type, 'it is not a type');
}

function textIn(schema: Keywords, node: SourceNode): Constant | undefined {
  return node.kind === 'string'
    ? { kind: 'string', value: node.value }
    : schema.unbuilt(node, 'listed values of another type', 'the type of the schema refuses it');
}

/** A schema whose type is neither `object` nor `array`, or that states none. */
export function readScalar(schema: Keywords): Shape | undefined {
  const type = schema.take('type');
  if (type?.kind !== 'string' || type.value !== 'string') {
    return refuseType(schema, type);
  }
  if (schema.peek('enum') === undefined) {
    return { kind: 'by-kind', kinds: { string: 'any' } };
  }
  const listed = schema.takeOf('enum', 'array');
  return (
    listed && {
      kind: 'values',
      values: listed.items.flatMap((node) => textIn(schema, node) ?? []),
    }
  );
}
