/**
 * The object family.
 *
 * A closed object is written as its keys and no more. TypeScript refuses an unknown key
 * only where an object is written in place, so the Zod schema is what closes it in full.
 */

import { isDeepStrictEqual } from 'node:util';

import { SyntaxKind, factory } from 'typescript';
import type { TypeElement, TypeNode } from 'typescript';

import { STRING } from '../../../build.js';
import type { Field, ObjectPart, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { identifier, property } from '../../tree.js';
import {
  allOf,
  joined,
  mapped,
  notYetBuilt,
  refuseOthers,
  unexpressible,
  within,
} from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import type { Scope } from './scope.js';

/**
 * The keys TypeScript takes every object to have, `{}` among them. One that is optional has
 * no type: an object without it is refused, for what it inherits is not of the key's type.
 */
const INHERITED: ReadonlySet<string> = new Set([
  'constructor',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  'toString',
  'valueOf',
]);

function writeField(
  name: string,
  { presence, shape, ...left }: Field,
  at: ModelPlace,
  scope: Scope,
): Written<TypeElement> {
  nothingElse(left);
  const place = within(at, { step: 'field', name });
  return presence === 'optional' && INHERITED.has(name)
    ? unexpressible(place, 'objects', 'TypeScript finds in every object a key that it inherits')
    : mapped(scope.write(shape, place), (type) => property(name, type, presence));
}

/** The shape every key must satisfy, unless every key does, as each is a string (SPEC-G-5). */
function refusingNames(names: Shape | undefined): Shape | undefined {
  return names?.kind === 'every' || isDeepStrictEqual(names, STRING) ? undefined : names;
}

/** Every key of an object that names none, as an index signature. */
function everyKey(type: TypeNode): TypeElement {
  const key = factory.createParameterDeclaration(
    undefined,
    undefined,
    identifier('key'),
    undefined,
    factory.createKeywordTypeNode(SyntaxKind.StringKeyword),
  );
  return factory.createIndexSignature(undefined, [key], type);
}

/**
 * What an object says of any other key. An index signature must hold for the named keys
 * too, so it is written only where there are none. `{}` is the type of every value but
 * null, so a closed object with no keys is written as one in which no key has a value.
 */
function writeRest(
  rest: ObjectPart['rest'],
  hasFields: boolean,
  at: ModelPlace,
  scope: Scope,
): Written<readonly TypeElement[]> {
  if (typeof rest !== 'object' || rest.kind === 'every') {
    return notYetBuilt(at, 'unknown keys', typeof rest === 'object' ? rest.kind : rest);
  }
  if (rest.kind === 'none') {
    const never = factory.createKeywordTypeNode(SyntaxKind.NeverKeyword);
    return { ok: true, value: hasFields ? [] : [everyKey(never)] };
  }
  if (hasFields) {
    return notYetBuilt(at, 'unknown keys', 'they have a shape, beside keys that are named');
  }
  return mapped(scope.write(rest, within(at, { step: 'rest' })), (type) => [everyKey(type)]);
}

export function writeObject(
  part: 'any' | ObjectPart,
  at: ModelPlace,
  scope: Scope,
): Written<TypeNode> {
  if (part === 'any') {
    return notYetBuilt(at, 'objects', 'nothing is said of the keys');
  }
  const {
    fields = new Map<string, Field>(),
    rest,
    names,
    patterns,
    required,
    count,
    ...left
  } = part;
  const others = { patterns, required, count, names: refusingNames(names) };
  const members = allOf([
    ...[...fields].map(([name, field]) => writeField(name, field, at, scope)),
    ...refuseOthers(at, 'objects', others, left),
  ]);
  return joined(members, writeRest(rest, fields.size > 0, at, scope), (named, rested) =>
    factory.createTypeLiteralNode([...named, ...rested]),
  );
}
