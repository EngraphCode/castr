/**
 * A schema of a document read as a shape. This file says which family of keywords reads a
 * schema; each family is a file of its own. What a schema says without changing what it
 * accepts is read here, for every family.
 */

import { at, named } from '../../build.js';
import type { DefinitionId, Shape } from '../../model.js';
import type { Defined } from '../../root.js';
import { readArray } from './array.js';
import { isChoice, readChoice } from './choice.js';
import { Keywords } from './keywords.js';
import type { ReadFamily, Reading } from './keywords.js';
import { readObject } from './object.js';
import { nodeAt, targetOf } from './pointer.js';
import { readScalar } from './scalar.js';
import { notRead, notYetBuilt } from './source.js';
import type { Read, SourceNode, Steps } from './source.js';

type Said = Extract<Shape, { readonly kind: 'said' }>['said'];

const SCHEMAS = ['components', 'schemas'] as const;

/** Where the model holds a schema its document gives a name. */
function namedId(name: string): DefinitionId {
  return at(named(name));
}

/** The name a schema is given by its place, where it has one. */
function nameAt([first, second, name, ...deeper]: Steps): string | undefined {
  const isNamed = first === SCHEMAS[0] && second === SCHEMAS[1] && deeper.length === 0;
  return isNamed ? name : undefined;
}

/** A reference becomes an edge to the schema it names, which is never read in its place. */
function readReference(schema: Keywords): Shape | undefined {
  const reference = schema.takeOf('$ref', 'string');
  if (reference === undefined) {
    return undefined;
  }
  const target = targetOf(schema.reading.root, reference);
  if (!target.ok) {
    schema.reading.refusals.push(...target.error);
    return undefined;
  }
  const name = nameAt(target.value.place.steps);
  return name === undefined
    ? schema.unbuilt(reference, 'references to a schema with no name', reference.value)
    : { kind: 'reference', edge: { target: { state: 'resolved', to: namedId(name) } } };
}

function readSaid(schema: Keywords): Said {
  const title = schema.takeOf('title', 'string');
  const description = schema.takeOf('description', 'string');
  const supplied = schema.take('default');
  const example = schema.take('example');
  const value = supplied && schema.constant(supplied);
  const shown = example && schema.constant(example);
  return {
    ...(title && { title: title.value }),
    ...(description && { description: description.value }),
    ...(value && { default: value }),
    ...(shown && { examples: [shown] }),
  };
}

/** The family that reads a schema. It depends on keywords alone, never on what is built. */
function familyOf(schema: Keywords): ReadFamily {
  if (schema.peek('$ref') !== undefined) {
    return readReference;
  }
  if (isChoice(schema)) {
    return readChoice;
  }
  const type = schema.peek('type');
  switch (type?.kind === 'string' ? type.value : undefined) {
    case 'object':
      return readObject;
    case 'array':
      return readArray;
    default:
      return readScalar;
  }
}

function readKeywords(schema: Keywords): Shape | undefined {
  const said = readSaid(schema);
  const shape = familyOf(schema)(schema);
  schema.refuseTheRest();
  return shape === undefined || Object.keys(said).length === 0
    ? shape
    : { kind: 'said', said, of: shape };
}

/** Reads a schema that stands anywhere in a document, or gives every refusal in it. */
export function readSchema(node: SourceNode, root: SourceNode): Read<Shape> {
  const reading: Reading = {
    root,
    refusals: [],
    schema: (inner) => {
      if (inner.kind === 'object') {
        return readKeywords(new Keywords(inner, reading));
      }
      const refused =
        inner.kind === 'boolean'
          ? notYetBuilt(inner, 'schemas that are a boolean', 'the schema has no keywords')
          : notRead(inner, 'validity', 'a schema is an object or a boolean');
      reading.refusals.push(...refused.error);
      return undefined;
    },
  };
  const shape = reading.schema(node);
  const [first, ...rest] = reading.refusals;
  if (first !== undefined) {
    return { ok: false, error: [first, ...rest] };
  }
  if (shape === undefined) {
    throw new Error('a schema was refused and no refusal says why');
  }
  return { ok: true, value: shape };
}

/** The definition of a schema its document names. `undefined` where it names none so. */
export function readNamedSchema(
  root: SourceNode,
  name: string,
): Read<Defined<'shape'>> | undefined {
  const node = nodeAt(root, [...SCHEMAS, name]);
  if (node === undefined) {
    return undefined;
  }
  const shape = readSchema(node, root);
  return shape.ok
    ? { ok: true, value: { id: namedId(name), aliases: [], is: shape.value } }
    : shape;
}
