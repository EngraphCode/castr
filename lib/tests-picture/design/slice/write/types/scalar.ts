/**
 * The scalar family: strings, numbers, booleans, null, and the values a schema lists.
 */

import { SyntaxKind, factory } from 'typescript';
import type { TypeNode } from 'typescript';

import type { ByKind, Constant } from '../../../model.js';
import { stringNode } from '../../tree.js';
import { allOf, mapped, notYetBuilt, refuseOthers } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

type Part<K extends keyof ByKind> = NonNullable<ByKind[K]>;

export function writeString(part: Part<'string'>, at: ModelPlace): Written<TypeNode> {
  const others = part === 'any' ? [] : refuseOthers(at, 'strings', part);
  return mapped(allOf(others), () => factory.createKeywordTypeNode(SyntaxKind.StringKeyword));
}

export function writeNumber(_part: Part<'number'>, at: ModelPlace): Written<TypeNode> {
  return notYetBuilt(at, 'numbers', 'a number');
}

export function writeBoolean(_part: Part<'boolean'>, at: ModelPlace): Written<TypeNode> {
  return notYetBuilt(at, 'booleans', 'a boolean');
}

export function writeNull(_part: Part<'null'>, at: ModelPlace): Written<TypeNode> {
  return notYetBuilt(at, 'null', 'a null');
}

function writeValue(value: Constant, at: ModelPlace): Written<TypeNode> {
  return value.kind === 'string'
    ? { ok: true, value: factory.createLiteralTypeNode(stringNode(value.value)) }
    : notYetBuilt(at, 'listed values', value.kind);
}

export function writeValues(values: readonly Constant[], at: ModelPlace): Written<TypeNode> {
  if (values.length < 2) {
    return notYetBuilt(at, 'listed values', 'fewer than two values');
  }
  return mapped(allOf(values.map((value) => writeValue(value, at))), (types) =>
    factory.createUnionTypeNode(types),
  );
}
