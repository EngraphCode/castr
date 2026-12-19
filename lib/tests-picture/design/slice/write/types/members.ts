/**
 * The pieces every type of the module is made of: keys and what they hold.
 */

import { SyntaxKind, factory } from 'typescript';
import type { PropertySignature, TypeNode } from 'typescript';

import type { DefinitionId, Status } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { printStatus } from '../../grammar/status.js';
import { identifier, property, stringNode } from '../../tree.js';
import { allOf, mapped, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

/** A key of a type. A number is the key of an exact status, which clients look up by number. */
export interface Member {
  readonly key: string | number;
  readonly presence: 'required' | 'optional';
  readonly type: TypeNode;
}

export function keyOf(on: Status): string | number {
  if (on.status !== 'code') {
    return printStatus(on);
  }
  const { status: _status, code, ...left } = on;
  nothingElse(left);
  return code;
}

export function placeOf({ id }: { readonly id: DefinitionId }): ModelPlace {
  return { definition: id, steps: [] };
}

export function required(key: string | number, type: TypeNode): Member {
  return { key, presence: 'required', type };
}

/** A key that stands for something the document does not hold: no value may be given for it. */
export function absent(key: string): Member {
  const type = factory.createKeywordTypeNode(SyntaxKind.NeverKeyword);
  return { key, presence: 'optional', type };
}

export function signature({ key, presence, type }: Member): PropertySignature {
  return typeof key === 'string'
    ? property(key, type, presence)
    : factory.createPropertySignature(
        undefined,
        factory.createNumericLiteral(key),
        undefined,
        type,
      );
}

/** The type of these members. `{}` would take nearly any value, so no members is its own type. */
export function typeOfMembers(members: readonly Member[]): TypeNode {
  return members.length === 0
    ? factory.createTypeReferenceNode(identifier('Record'), [
        factory.createKeywordTypeNode(SyntaxKind.StringKeyword),
        factory.createKeywordTypeNode(SyntaxKind.NeverKeyword),
      ])
    : factory.createTypeLiteralNode(members.map(signature));
}

/** What every member came to. Two of one key would be one property with two types. */
export function distinct(
  members: readonly Written<Member>[],
  at: ModelPlace,
): Written<readonly Member[]> {
  const written = allOf(members);
  return written.ok && new Set(written.value.map(({ key }) => key)).size < written.value.length
    ? notYetBuilt(at, 'keys', 'two things of one key')
    : written;
}

export function typeOfAll(members: readonly Written<Member>[], at: ModelPlace): Written<TypeNode> {
  return mapped(distinct(members, at), typeOfMembers);
}

/** The type found by these keys, one after another, in a type the module exports. */
export function typeAt(exported: string, ...keys: readonly string[]): TypeNode {
  return keys.reduce<TypeNode>(
    (type, key) =>
      factory.createIndexedAccessTypeNode(type, factory.createLiteralTypeNode(stringNode(key))),
    factory.createTypeReferenceNode(identifier(exported)),
  );
}
