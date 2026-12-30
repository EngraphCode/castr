/**
 * Short ways to write values of the prototype by hand, for the cases and the tests.
 */

import type {
  ArrayPart,
  AtLeastOne,
  Bare,
  ByKind,
  DefinitionId,
  Field,
  Model,
  ObjectPart,
  Pattern,
  Resource,
  ResourceId,
  Shape,
  Step,
} from './model.js';
import type { Alias } from './types/alias.js';

export const DOCUMENT: ResourceId = { resource: 'of no known address' };

export function at(...place: Step[]): DefinitionId {
  return { resource: DOCUMENT, place };
}

export function identified(as: string): ResourceId {
  return { resource: 'identified', as };
}

export function inResource(uri: string, ...place: Step[]): DefinitionId {
  return { resource: identified(uri), place };
}

/** The name a document files a thing under, which is at another place. */
export function filedAs(name: string, where: ResourceId = DOCUMENT): Alias {
  return { kind: 'component', name, in: where };
}

export function named(name: string): Step {
  return { step: 'named', name };
}

export const ROOT = at();
export const EVERY: Bare = { kind: 'every' };
export const NONE: Bare = { kind: 'none' };
/** A schema that names no kind accepts every kind. */
export const ANY: Required<ByKind> = {
  null: 'any',
  boolean: 'any',
  number: 'any',
  string: 'any',
  array: 'any',
  object: 'any',
};
export const STRING: Bare = { kind: 'by-kind', kinds: { string: 'any' } };
export const NUMBER: Bare = { kind: 'by-kind', kinds: { number: 'any' } };

export function ref(to: DefinitionId): Bare {
  return { kind: 'reference', edge: { target: { state: 'resolved', to } } };
}

export function fields(
  shapes: Record<string, Shape>,
  required: readonly string[] = [],
): Map<string, Field> {
  return new Map(
    Object.entries(shapes).map(([name, shape]) => [
      name,
      { presence: required.includes(name) ? 'required' : 'optional', shape },
    ]),
  );
}

/** A schema with `type: object`. */
export function object(part: Partial<ObjectPart>): Bare {
  return { kind: 'by-kind', kinds: { object: { rest: 'unstated', ...part } } };
}

/** A schema that names no kind and says something of objects. */
export function ofObjects(part: Partial<ObjectPart>): Bare {
  return { kind: 'by-kind', kinds: { ...ANY, object: { rest: 'unstated', ...part } } };
}

/** A schema with `type: array`. */
export function array(part: Partial<ArrayPart>): Bare {
  return { kind: 'by-kind', kinds: { array: { after: 'unstated', ...part } } };
}

/** A schema that names no kind and says something of arrays. */
export function ofArrays(part: Partial<ArrayPart>): Bare {
  return { kind: 'by-kind', kinds: { ...ANY, array: { after: 'unstated', ...part } } };
}

export function all(...of: AtLeastOne<Shape>): Bare {
  return { kind: 'all', of };
}

export function closed(over: Shape): Bare {
  return { kind: 'rest-of', over, keys: NONE };
}

export function pattern(source: string): Pattern {
  return { dialect: 'ecma-262', source, flags: ['u'] };
}

export function model(
  root: Shape,
  others: readonly (readonly [DefinitionId, Shape, ...Alias[]])[] = [],
  resources: readonly Resource[] = [],
): Model {
  return {
    entry: ROOT,
    resources,
    record: { written: [], places: [], closed: [], ignored: [] },
    definitions: [
      { id: ROOT, aliases: [], shape: root },
      ...others.map(([id, shape, ...aliases]) => ({ id, aliases, shape })),
    ],
  };
}
