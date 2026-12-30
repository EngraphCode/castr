/**
 * The scalar family: strings, numbers, booleans, null, and the values a schema lists.
 */

import { SyntaxKind, factory } from 'typescript';
import type { TypeNode } from 'typescript';

import { toDouble } from '../../../exact.js';
import type { Bound, ByKind, Constant, NumberPart, StringPart } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { stringNode } from '../../tree.js';
import { allOf, mapped, notYetBuilt, refuseOthers, unexpressible } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

type Part<K extends keyof ByKind> = NonNullable<ByKind[K]>;

/** A text of any format is a `string`. A type says which kind of value, and nothing of a format or a bound: Zod checks those. */
export function writeString(part: Part<'string'>, at: ModelPlace): Written<TypeNode> {
  const { format: _format, length, patterns, ...left }: StringPart = part === 'any' ? {} : part;
  const others = refuseOthers(at, 'strings', { length, patterns }, left);
  return mapped(allOf(others), () => factory.createKeywordTypeNode(SyntaxKind.StringKeyword));
}

/**
 * A bound that no number of JavaScript is. Zod's writer refuses it too, so that no type is
 * written where its schema is not.
 */
function refusedBound(bound: Bound, at: ModelPlace): Written<never>[] {
  // Whether the bound is itself accepted is not in a type.
  const { value, exclusive: _exclusive, ...left } = bound;
  nothingElse(left);
  return toDouble(value).ok ? [] : [unexpressible(at, 'numbers', 'no double is this bound')];
}

export function writeNumber(part: Part<'number'>, at: ModelPlace): Written<TypeNode> {
  const { most, whole, least, multipleOf, nearMultipleOf, format, ...left }: NumberPart =
    part === 'any' ? {} : part;
  const others = refuseOthers(
    at,
    'numbers',
    { whole, least, multipleOf, nearMultipleOf, format },
    left,
  );
  const bound = most === undefined ? [] : refusedBound(most, at);
  return mapped(allOf([...bound, ...others]), () =>
    factory.createKeywordTypeNode(SyntaxKind.NumberKeyword),
  );
}

/** Nothing can be said of a boolean or of null yet. What the model comes to say is refused. */
export function writeBoolean(part: Part<'boolean'>, at: ModelPlace): Written<TypeNode> {
  const others = part === 'any' ? [] : refuseOthers(at, 'booleans', {}, part);
  return mapped(allOf(others), () => factory.createKeywordTypeNode(SyntaxKind.BooleanKeyword));
}

export function writeNull(part: Part<'null'>, at: ModelPlace): Written<TypeNode> {
  const others = part === 'any' ? [] : refuseOthers(at, 'null', {}, part);
  return mapped(allOf(others), () => factory.createLiteralTypeNode(factory.createNull()));
}

function writeValue(value: Constant, at: ModelPlace): Written<TypeNode> {
  if (value.kind !== 'string') {
    return notYetBuilt(at, 'listed values', value.kind);
  }
  const { kind: _kind, value: text, ...left } = value;
  nothingElse(left);
  return { ok: true, value: factory.createLiteralTypeNode(stringNode(text)) };
}

export function writeValues(values: readonly Constant[], at: ModelPlace): Written<TypeNode> {
  const written = allOf(values.map((value) => writeValue(value, at)));
  if (!written.ok) {
    return written;
  }
  const [first, ...rest] = written.value;
  if (first === undefined) {
    return notYetBuilt(at, 'listed values', 'no values');
  }
  return {
    ok: true,
    value: rest.length === 0 ? first : factory.createUnionTypeNode(written.value),
  };
}
