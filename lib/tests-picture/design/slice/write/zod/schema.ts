/**
 * The dispatcher: which family writes each kind of shape, and each kind of value.
 *
 * Both tables are typed over every kind the model has, so a kind added to the model does
 * not compile until it has a writer here. A family that has not built a form refuses it.
 */

import { factory } from 'typescript';
import type { Expression } from 'typescript';

import type { ByKind, Edge, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { allOf, notYetBuilt } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { writeArray } from './array.js';
import { writeChoice } from './choice.js';
import { writeObject } from './object.js';
import { writeSaid } from './said.js';
import { writeBoolean, writeNull, writeNumber, writeString, writeValues } from './scalar.js';
import { zod } from './scope.js';
import type { Scope } from './scope.js';

type Kinds = { readonly [K in Shape['kind']]: Extract<Shape, { readonly kind: K }> };

/** A shape of one of the kinds `K`, written so that its kind picks its own writer. */
type ShapeOf<K extends Shape['kind']> = {
  readonly [P in K]: { readonly kind: P } & Kinds[P];
}[K];

type ShapeWriters = {
  readonly [K in Shape['kind']]: (
    shape: Kinds[K],
    at: ModelPlace,
    scope: Scope,
  ) => Written<Expression>;
};

type KindWriters = {
  readonly [K in keyof ByKind]-?: (
    kinds: ByKind,
    at: ModelPlace,
    scope: Scope,
  ) => Written<Expression> | undefined;
};

const KINDS: KindWriters = {
  string: ({ string: part }, at) => part && writeString(part, at),
  number: ({ number: part }, at) => part && writeNumber(part, at),
  boolean: ({ boolean: part }, at) => part && writeBoolean(part, at),
  null: ({ null: part }, at) => part && writeNull(part, at),
  array: ({ array: part }, at, scope) => part && writeArray(part, at, scope),
  object: ({ object: part }, at, scope) => part && writeObject(part, at, scope),
};

/** One schema for each kind of value accepted. No value is of two kinds. */
function writeKinds(kinds: ByKind, at: ModelPlace, scope: Scope): Written<Expression> {
  const written = allOf(Object.values(KINDS).flatMap((write) => write(kinds, at, scope) ?? []));
  if (!written.ok) {
    return written;
  }
  const [first, ...rest] = written.value;
  if (first === undefined) {
    return notYetBuilt(at, 'shapes', 'no kind of value is accepted');
  }
  return {
    ok: true,
    value:
      rest.length === 0 ? first : zod('union', factory.createArrayLiteralExpression(written.value)),
  };
}

function writeReference(
  { target, ...left }: Edge,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  nothingElse(left);
  return target.state === 'resolved'
    ? scope.refer(target.to, at)
    : notYetBuilt(at, 'references', target.state);
}

const SHAPES: ShapeWriters = {
  every: (_shape, at) => notYetBuilt(at, 'shapes', 'every value is accepted'),
  none: (_shape, at) => notYetBuilt(at, 'shapes', 'no value is accepted'),
  'by-kind': ({ kinds }, at, scope) => writeKinds(kinds, at, scope),
  values: ({ values }, at) => writeValues(values, at),
  all: writeChoice,
  some: writeChoice,
  one: writeChoice,
  first: writeChoice,
  'by-key': (_shape, at) => notYetBuilt(at, 'choices', 'by-key'),
  not: writeChoice,
  when: writeChoice,
  reference: ({ edge }, at, scope) => writeReference(edge, at, scope),
  'reference-in-scope': (_shape, at) => notYetBuilt(at, 'references', 'a reference in scope'),
  'rest-of': (_shape, at) => notYetBuilt(at, 'shapes', 'what another shape leaves over'),
  'absent-becomes': (_shape, at) => notYetBuilt(at, 'defaults', 'an absent value becomes another'),
  said: writeSaid,
};

/** The Zod expression of a shape. */
export function writeShape<K extends Shape['kind']>(
  shape: ShapeOf<K>,
  at: ModelPlace,
  scope: Scope,
): Written<Expression> {
  return SHAPES[shape.kind](shape, at, scope);
}
