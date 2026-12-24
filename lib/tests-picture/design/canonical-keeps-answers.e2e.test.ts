/**
 * Every rule of the canonical form keeps every answer of the evaluator: what is accepted, what
 * is produced, and which keys and items are accounted for, for a value and for an absent one.
 *
 * It is asked of each shape of the cases, under each wrapper a rule takes away, and of shapes
 * made by chance from one seed. Each is asked alone and in every place that can tell two shapes
 * apart. The words heard on the way are left out, for the canonical form joins them on purpose.
 */

import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../refusals/judge.js';

import {
  EVERY,
  NONE,
  NUMBER,
  ROOT,
  STRING,
  all,
  array,
  at,
  closed,
  fields,
  named,
  object,
  ofArrays,
  ofObjects,
  ref,
} from './build.js';
import { canonical } from './canonical.js';
import { VALUES } from './cases-as-values.js';
import { asStated } from './evaluate.js';
import type { Given, Outcome } from './evaluate.js';
import type { Bare, Model, Shape } from './model.js';
import { defaulting, saying } from './shapes.js';

const TEXT = { kind: 'string', value: 'x' } as const;

function orElse(of: Shape, checked = true): Shape {
  return defaulting({ kind: 'absent-becomes', value: TEXT, checked }, of);
}

const HELD = at(named('held'));
const DEFAULTED = at(named('defaulted'));
const SHUT = at(named('shut'));
const A = fields({ a: STRING });

/** What the shapes refer to: a default, an object that is closed, and the shape in question. */
const OTHERS: Model['definitions'] = [
  { id: DEFAULTED, aliases: [], shape: orElse(STRING) },
  { id: SHUT, aliases: [], shape: object({ fields: A, rest: NONE }) },
];

/** Every place that tells apart two shapes that accept the same values when they stand alone. */
const PLACES: Readonly<Record<string, (shape: Shape) => Shape>> = {
  alone: (shape) => shape,
  'a field that may be absent': (shape) => object({ fields: fields({ a: shape }) }),
  'a field that must be there': (shape) => object({ fields: fields({ a: shape }, ['a']) }),
  'an item': (shape) => array({ after: shape }),
  'beside another': (shape) => all(shape, ofObjects({ fields: fields({ b: EVERY }) })),
  'under a closure over keys and items': (shape) => ({
    kind: 'rest-of',
    over: all(shape, EVERY),
    keys: NONE,
    items: NONE,
  }),
  'a side of a Zod intersection': (shape) => ({
    kind: 'all',
    unknownKeys: 'together',
    of: [shape, object({ fields: fields({ b: EVERY }), rest: NONE })],
  }),
};

const INSTANCES: readonly Given[] = [
  { present: false },
  ...[
    null,
    true,
    1,
    'x',
    'y',
    [],
    ['x'],
    ['x', 1],
    [1, 1],
    {},
    { a: 'x' },
    { a: 1 },
    { b: 1 },
    { a: 'x', b: 1 },
    { a: 'x', b: 1, c: true },
  ].map((value: JsonValue): Given => ({ present: true, value })),
];

/** An answer, without the words heard, or none where the evaluator does not work one out. */
function answerOf(model: Model, given: Given): unknown {
  let outcome: Outcome;
  try {
    outcome = asStated(model, given);
  } catch (cause) {
    return { noAnswer: cause };
  }
  return outcome.accepted
    ? { ...outcome, notes: accounted(outcome.notes, given.present ? given.value : undefined) }
    : outcome;
}

type Notes = Extract<Outcome, { accepted: true }>['notes'];

function inside(value: JsonValue | undefined, step: string | number): JsonValue | undefined {
  return typeof value === 'object' && value !== null
    ? new Map<string, JsonValue>(Object.entries(value)).get(String(step))
    : undefined;
}

/**
 * What is noted of a value, as anything that asks of it can tell: whether an object is described
 * is asked of the keys nothing accounts for, and a place of which nothing is noted is none.
 */
function accounted(
  { keys, items, described, below }: Notes,
  value: JsonValue | undefined,
): unknown {
  const isLoose = Object.keys(value ?? {}).some((key) => !keys.has(key));
  const noted = [...below]
    .map(([step, notes]) => [step, accounted(notes, inside(value, step))] as const)
    .filter(([, notes]) => notes !== undefined);
  return keys.size === 0 && items.size === 0 && !(described && isLoose) && noted.length === 0
    ? undefined
    : { keys, items, described: described && isLoose, below: new Map(noted) };
}

function hasNoAnswer(answer: unknown): boolean {
  return typeof answer === 'object' && answer !== null && 'noAnswer' in answer;
}

/** The places and values where the canonical form of a shape answers otherwise than it does. */
function changes(shape: Shape, others: Model): readonly string[] {
  const short = canonical(shape);
  const having = (entry: Shape, held: Shape): Model => ({
    ...others,
    entry: ROOT,
    definitions: [
      { id: ROOT, aliases: [], shape: entry },
      { id: HELD, aliases: [], shape: held },
      ...OTHERS,
      ...others.definitions.filter(({ id }) => !isDeepStrictEqual(id, ROOT)),
    ],
  });
  return Object.entries(PLACES).flatMap(([place, put]) =>
    [
      { by: place, stated: having(put(shape), shape), made: having(put(short), shape) },
      {
        by: `${place}, whole`,
        stated: having(put(shape), shape),
        made: having(canonical(put(shape)), shape),
      },
      {
        by: `${place}, by reference`,
        stated: having(put(ref(HELD)), shape),
        made: having(put(ref(HELD)), short),
      },
    ].flatMap(({ by, stated, made }) =>
      INSTANCES.flatMap((given) => {
        const before = answerOf(stated, given);
        return hasNoAnswer(before) || isDeepStrictEqual(before, answerOf(made, given))
          ? []
          : [`${by}: ${given.present ? JSON.stringify(given.value) : 'absent'}`];
      }),
    ),
  );
}

const ALONE: Model = {
  entry: ROOT,
  definitions: [],
  resources: [],
  record: { written: [], places: [], closed: [], ignored: [] },
};

/** Every wrapper that some rule takes away from one shape. */
const WRAPPERS: Readonly<Record<string, (shape: Shape) => Shape>> = {
  'all of one': (shape) => all(shape),
  'all of it and anything': (shape) => all(shape, EVERY),
  'all of all of one': (shape) => all(all(shape), STRING),
  'together of one': (shape) => ({ kind: 'all', unknownKeys: 'together', of: [shape] }),
  'together of together': (shape) => ({
    kind: 'all',
    unknownKeys: 'together',
    of: [{ kind: 'all', unknownKeys: 'together', of: [shape, ofObjects({ rest: NONE })] }, EVERY],
  }),
  'some of one': (shape) => ({ kind: 'some', of: [shape] }),
  'one of one': (shape) => ({ kind: 'one', of: [shape] }),
  'first of one': (shape) => ({ kind: 'first', of: [shape] }),
  'some of it and a null': (shape) => ({
    kind: 'some',
    of: [shape, { kind: 'by-kind', kinds: { null: 'any' } }],
  }),
  'not not': (shape) => ({ kind: 'not', of: { kind: 'not', of: shape } }),
  'a test all pass': (shape) => ({ kind: 'tested', of: shape, by: all(EVERY) }),
  closed: (shape) => closed(shape),
  'keys dropped': (shape) => ({ kind: 'rest-of', over: shape, keys: 'dropped' }),
  'items closed': (shape) => ({ kind: 'rest-of', over: shape, items: NONE }),
  'a default': (shape) => orElse(shape),
  'a default round one': (shape) => orElse(all(shape), false),
  'one round a default': (shape) => all(orElse(shape)),
  'words round one': (shape) => saying({ title: 'outer' }, all(saying({ title: 'in' }, shape))),
};

const PLAIN: readonly Shape[] = [
  EVERY,
  NONE,
  STRING,
  NUMBER,
  { kind: 'values', values: [TEXT, TEXT] },
  {
    kind: 'template',
    pieces: [
      { piece: 'text', text: 'x' },
      { piece: 'text', text: '' },
    ],
  },
  object({ fields: A }),
  object({ fields: A, rest: NONE }),
  object({ fields: A, rest: 'dropped' }),
  object({ fields: A, rest: { kind: 'not', of: EVERY } }),
  object({ fields: fields({ a: orElse(STRING) }), required: new Set(['b']) }),
  ofObjects({ fields: fields({ b: NUMBER }), rest: EVERY }),
  ofArrays({ contains: { shape: STRING, least: 0n } }),
  array({ positions: [STRING], after: 'unstated' }),
  array({ after: NUMBER }),
  ref(DEFAULTED),
  ref(SHUT),
  orElse(STRING),
];

/** Numbers by chance, the same on every run. */
function chance(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (state * 48271) % 2147483647;
    return state % below;
  };
}

function pick<Member>(from: readonly Member[], next: (below: number) => number): Member {
  const member = from[next(from.length)];
  if (member === undefined) {
    throw new Error('nothing to pick from');
  }
  return member;
}

const JOINS: readonly ((one: Shape, other: Shape) => Bare)[] = [
  (one, other) => all(one, other),
  (one, other) => ({ kind: 'all', unknownKeys: 'together', of: [one, other] }),
  (one, other) => ({ kind: 'some', of: [one, other] }),
  (one, other) => ({ kind: 'one', of: [one, other] }),
  (one, other) => ({ kind: 'first', of: [one, other] }),
  (one, other) => ({ kind: 'when', test: one, then: other }),
  (one, other) => ({ kind: 'tested', of: one, by: other }),
  (one, other) => ({ kind: 'rest-of', over: one, keys: other, items: other }),
  (one, other) => object({ fields: fields({ a: one }), rest: other }),
  (one, other) => array({ positions: [one], after: other }),
  (one, other) => ofArrays({ contains: { shape: one, least: 1n }, after: other }),
  (one, other) => ({
    kind: 'by-key',
    key: 'a',
    branches: [{ on: [TEXT], shape: one }],
    otherwise: other.kind === 'every' ? 'the first that accepts' : 'refuse',
  }),
];

function made(depth: number, next: (below: number) => number): Shape {
  if (depth === 0 || next(4) === 0) {
    return pick(PLAIN, next);
  }
  return next(2) === 0
    ? pick(Object.values(WRAPPERS), next)(made(depth - 1, next))
    : pick(JOINS, next)(made(depth - 1, next), made(depth - 1, next));
}

describe('the canonical form answers as the shape does', () => {
  it.each(Object.entries(WRAPPERS))('round each plain shape: %s', (_name, wrap) => {
    expect(
      PLAIN.flatMap((shape, index) =>
        changes(wrap(shape), ALONE).map((change) => `${index}: ${change}`),
      ),
    ).toEqual([]);
  });

  it('for each shape of the cases, under each wrapper', () => {
    const shapes = Object.entries(VALUES).flatMap(([id, documents]) =>
      Object.values(documents).flatMap((value) =>
        value.definitions.map(({ shape }) => ({ id, value, shape })),
      ),
    );
    const changed = shapes.flatMap(({ id, value, shape }) =>
      Object.entries(WRAPPERS).flatMap(([name, wrap]) =>
        changes(wrap(shape), value).map((change) => `${id}, ${name}: ${change}`),
      ),
    );

    expect(changed).toEqual([]);
  });

  it('for shapes made by chance', () => {
    const next = chance(20261219);
    const shapes = Array.from({ length: 1500 }, () => made(3, next));
    const changed = shapes.flatMap((shape) => {
      const [first] = changes(shape, ALONE);
      return first === undefined ? [] : [{ first, shape }];
    });

    expect(changed.slice(0, 3)).toEqual([]);
  });

  it('is its own canonical form', () => {
    const next = chance(1219);
    const shapes = Array.from({ length: 1500 }, () => canonical(made(3, next)));

    expect(shapes.filter((shape) => !isDeepStrictEqual(canonical(shape), shape))).toEqual([]);
  });
});
