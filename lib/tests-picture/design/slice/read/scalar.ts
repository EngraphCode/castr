/**
 * Schemas of text, numbers, booleans and null, alone or one of several, and of the texts a
 * schema lists. Every other scalar is refused.
 */

import type { ByKind, Constant, NumberPart, Shape, StringPart } from '../../model.js';
import { ofKinds, ofValues } from '../../shapes.js';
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

/** The types a schema states, each once. One that is no type is refused. */
function readTypes(schema: Keywords, type: SourceNode): readonly string[] | undefined {
  const stated = type.kind === 'array' ? type.items : [type];
  const types = stated.flatMap((node) =>
    node.kind === 'string' && TYPES.has(node.value)
      ? [node.value]
      : (schema.invalid(node, 'it is not a type') ?? []),
  );
  if (types.length < stated.length) {
    return undefined;
  }
  return types.length === 0 || new Set(types).size < types.length
    ? schema.invalid(type, 'a list of types holds at least one, and each once')
    : types;
}

/** `format` asserts, whatever its source makes of it (SPEC-P-3). A name nobody defines does not. */
function readString(schema: Keywords): 'any' | StringPart {
  const format = schema.takeOf('format', 'string');
  if (format === undefined) {
    return 'any';
  }
  if (format.value !== 'uri') {
    schema.unbuilt(format, 'a format', format.value);
    return 'any';
  }
  return { format: { name: 'uri', whose: 'shared' } };
}

function readNumber(schema: Keywords): 'any' | NumberPart {
  const maximum = schema.takeOf('maximum', 'number');
  const most = maximum && schema.constant(maximum);
  return most?.kind === 'number' ? { most: { value: most.value, exclusive: false } } : 'any';
}

function readKinds(schema: Keywords, types: readonly string[]): ByKind {
  return {
    ...(types.includes('null') && { null: 'any' }),
    ...(types.includes('boolean') && { boolean: 'any' }),
    ...(types.includes('number') && { number: readNumber(schema) }),
    ...(types.includes('string') && { string: readString(schema) }),
  };
}

/** The values a schema lists, or the nodes of them, where it lists any. */
function listedIn(schema: Keywords): readonly SourceNode[] | undefined {
  const constant = schema.take('const');
  return constant === undefined ? schema.takeOf('enum', 'array')?.items : [constant];
}

/** A listed value. Only a text is read, and only where the type lets a text be. */
function textIn(schema: Keywords, types: readonly string[], node: SourceNode): readonly Constant[] {
  if (node.kind !== 'string') {
    schema.unbuilt(node, 'listed values that are not text', node.kind);
    return [];
  }
  if (!types.includes('string')) {
    schema.unbuilt(node, 'listed values of another type', 'the type of the schema refuses it');
    return [];
  }
  return [{ kind: 'string', value: node.value }];
}

const READ: ReadonlySet<string> = new Set(['null', 'boolean', 'number', 'string']);

/** A schema whose one type is neither `object` nor `array`, or that states a list, or none. */
export function readScalar(schema: Keywords): Shape | undefined {
  const type = schema.take('type');
  if (type === undefined) {
    return schema.unbuilt(schema.node, 'schemas with no type', 'the schema states no type');
  }
  const types = readTypes(schema, type);
  const other = types?.find((name) => !READ.has(name));
  if (types === undefined || other !== undefined) {
    return other === undefined
      ? undefined
      : schema.unbuilt(
          type,
          { says: 'the type', type: other },
          'the reader does not read this type here',
        );
  }
  if (schema.peek('const') === undefined && schema.peek('enum') === undefined) {
    return ofKinds(readKinds(schema, types));
  }
  const listed = listedIn(schema);
  return listed && ofValues(listed.flatMap((node) => textIn(schema, types, node)));
}
