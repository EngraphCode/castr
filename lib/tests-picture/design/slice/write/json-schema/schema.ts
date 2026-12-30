/**
 * The dispatcher: which family writes each kind of shape, and each kind of value.
 *
 * Both tables are typed over every kind the model has, so a kind added to the model does
 * not compile until it has a writer here. A family that has not built a form refuses it.
 */

import type { ByKind, Edge, Shape } from '../../../model.js';
import { nothingElse } from '../../../nothing-else.js';
import { resolvedIn } from '../../../shapes.js';
import { allOf, notYetBuilt, unbuiltShape } from '../refusal.js';
import type { ModelPlace, Written } from '../refusal.js';

import { writeArray } from './array.js';
import { writeAll, writeChoice } from './choice.js';
import { writeClosure, writeObject } from './object.js';
import { writeSaid } from './said.js';
import { writeNumber, writeString, writeValues } from './scalar.js';
import { joinKeywords } from './scope.js';
import type { Destination, JsonSchema, Scope } from './scope.js';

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
  ) => Written<JsonSchema>;
};

/** What is said of each kind of value, where it is accepted, besides its type. */
type KindWriters = {
  readonly [K in keyof ByKind]-?: (
    kinds: ByKind,
    at: ModelPlace,
    scope: Scope,
  ) => Written<JsonSchema> | undefined;
};

const NOTHING_SAID: Written<JsonSchema> = { ok: true, value: {} };

const KINDS: KindWriters = {
  string: ({ string: part }, at) => part && writeString(part, at),
  number: ({ number: part }, at) => part && writeNumber(part, at),
  boolean: ({ boolean: part }) => part && NOTHING_SAID,
  null: ({ null: part }) => part && NOTHING_SAID,
  array: ({ array: part }, at, scope) => part && writeArray(part, at, scope),
  object: ({ object: part }, at, scope) => part && writeObject(part, at, scope),
};

/** The kinds of value accepted. Each keyword applies to one kind, so they stand together. */
function writeKinds(kinds: ByKind, at: ModelPlace, scope: Scope): Written<JsonSchema> {
  const said = Object.entries(KINDS).flatMap(([type, write]) => {
    const written = write(kinds, at, scope);
    return written === undefined ? [] : [{ type, written }];
  });
  const keywords = allOf(said.map(({ written }) => written));
  if (!keywords.ok) {
    return keywords;
  }
  const [first, ...rest] = said.map(({ type }) => type);
  if (first === undefined) {
    return notYetBuilt(at, 'shapes', 'no kind of value is accepted');
  }
  const type = rest.length === 0 ? first : [first, ...rest];
  return { ok: true, value: { type, ...joinKeywords(keywords.value) } };
}

function writeReference(
  { target, ...left }: Edge,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  nothingElse(left);
  const to = resolvedIn(target);
  return to !== undefined ? scope.refer(to, at) : notYetBuilt(at, 'references', target.state);
}

const SHAPES: ShapeWriters = {
  every: (shape, at) => {
    const { kind: _kind, ...left } = shape;
    return unbuiltShape(left, at, 'shapes', 'every value is accepted');
  },
  none: (shape, at) => {
    const { kind: _kind, ...left } = shape;
    return unbuiltShape(left, at, 'shapes', 'no value is accepted');
  },
  'by-kind': (shape, at, scope) => {
    const { kind: _kind, kinds, ...left } = shape;
    nothingElse(left);
    return writeKinds(kinds, at, scope);
  },
  values: (shape, at) => {
    const { kind: _kind, values, ...left } = shape;
    nothingElse(left);
    return writeValues(values, at);
  },
  all: writeAll,
  some: writeChoice,
  one: writeChoice,
  first: (shape, at) => {
    const { kind, of: _of, ...left } = shape;
    return unbuiltShape(left, at, 'choices', kind);
  },
  'by-key': (shape, at) => {
    const { kind, key: _key, branches: _branches, otherwise: _otherwise, ...left } = shape;
    return unbuiltShape(left, at, 'choices', kind);
  },
  template: (shape, at) => {
    const { kind, pieces: _pieces, ...left } = shape;
    return unbuiltShape(left, at, 'shapes', kind);
  },
  tested: (shape, at) => {
    const { kind, of: _of, by: _by, ...left } = shape;
    return unbuiltShape(left, at, 'shapes', kind);
  },
  not: (shape, at) => {
    const { kind, of: _of, ...left } = shape;
    return unbuiltShape(left, at, 'choices', kind);
  },
  when: (shape, at) => {
    const { kind, test: _test, then: _then, otherwise: _otherwise, ...left } = shape;
    return unbuiltShape(left, at, 'choices', kind);
  },
  reference: (shape, at, scope) => {
    const { kind: _kind, edge, ...left } = shape;
    nothingElse(left);
    return writeReference(edge, at, scope);
  },
  'reference-in-scope': (shape, at) => {
    const { kind: _kind, anchor: _anchor, edge: _edge, ...left } = shape;
    return unbuiltShape(left, at, 'references', 'a reference in scope');
  },
  'rest-of': writeClosure,
  'absent-becomes': (shape, at) => {
    const { kind: _kind, of: _of, value: _value, checked: _checked, ...left } = shape;
    return unbuiltShape(left, at, 'defaults', 'an absent value becomes another');
  },
  said: writeSaid,
};

function writeShape<K extends Shape['kind']>(
  shape: ShapeOf<K>,
  at: ModelPlace,
  scope: Scope,
): Written<JsonSchema> {
  return SHAPES[shape.kind](shape, at, scope);
}

/** The schema of a shape, as its destination needs it. */
export function writeSchema(
  shape: Shape,
  at: ModelPlace,
  destination: Destination,
): Written<JsonSchema> {
  const open: Scope = {
    ...destination,
    accounted: false,
    write: (inner, place) => writeShape(inner, place, open),
    writeAccounted: (inner, place) => writeShape(inner, place, accounted),
    writeWithin: (inner, place) => writeShape(inner, place, open),
  };
  const accounted: Scope = {
    ...open,
    accounted: true,
    write: (inner, place) => writeShape(inner, place, accounted),
  };
  return writeShape(shape, at, open);
}
