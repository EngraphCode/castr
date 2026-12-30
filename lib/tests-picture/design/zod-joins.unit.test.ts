/**
 * Zod intersections of any sides, and tuples whose later positions have defaults, held to Zod.
 *
 * A side of an intersection gives back the keys it does not know, and the intersection refuses
 * those that no side knows. A side is as often a union, a record, another intersection or a
 * reference as it is an object, so every pair and every nesting of three is run against Zod.
 */

import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import type { JsonValue } from '../refusals/judge.js';

import {
  EVERY,
  NONE,
  NUMBER,
  STRING,
  array,
  at,
  fields,
  model,
  named,
  object,
  ref,
} from './build.js';
import { asStated } from './evaluate.js';
import { constantOf, exact } from './exact.js';
import type { AtLeastOne, Bare, Deciding, Model, ObjectPart, Shape, StringPart } from './model.js';

type Side = readonly [z.ZodType, Shape];

const on = (value: string): AtLeastOne<Deciding> => [{ kind: 'string', value }];
const filling = (of: Bare, value: JsonValue, checked = false): Shape => ({
  kind: 'absent-becomes',
  of,
  value: constantOf(value),
  checked,
});
const REF = at(named('Referred'));
const text = (part: StringPart): Shape => ({ kind: 'by-kind', kinds: { string: part } });
const first = (...of: AtLeastOne<Shape>): Shape => ({ kind: 'first', of });
const together = (...of: AtLeastOne<Shape>): Shape => ({
  kind: 'all',
  unknownKeys: 'together',
  of,
});
const holding = (key: string, shape: Shape, rest: ObjectPart['rest']): Shape =>
  object({ fields: fields({ [key]: shape }, [key]), rest });
const record = (names: Shape, rest: Shape): Shape => object({ names, rest });
const A: Bare = object({ fields: fields({ a: STRING }, ['a']), rest: NONE });
const LONG: Shape = text({ length: { least: 3n } });
const AT_LEAST_FIVE: Bare = {
  kind: 'by-kind',
  kinds: { number: { least: { value: exact(5n), exclusive: false } } },
};
const WHOLE: Shape = { kind: 'by-kind', kinds: { number: { whole: true } } };
const NULL: Shape = { kind: 'by-kind', kinds: { null: 'any' } };
const LISTED: Shape = { kind: 'values', values: [constantOf('a'), constantOf('long')] };

/** What an entry's shape refers to, beside it. */
function holder(entry: Shape): Model {
  const alone = model(entry);
  const referred = { id: REF, aliases: [], shape: together(A, holding('b', NUMBER, NONE)) };
  return { ...alone, definitions: [...alone.definitions, referred] };
}

const SIDES: Readonly<Record<string, Side>> = {
  'a closed object': [z.strictObject({ a: z.string() }), A],
  'another closed object': [z.strictObject({ b: z.number() }), holding('b', NUMBER, NONE)],
  'a stripped object': [z.object({ a: z.string() }), holding('a', STRING, 'dropped')],
  'an open object': [z.looseObject({ b: z.number() }), holding('b', NUMBER, EVERY)],
  anything: [z.unknown(), EVERY],
  'a record of long names': [z.record(z.string().min(3), z.number()), record(LONG, NUMBER)],
  'a record of listed names': [
    z.partialRecord(z.enum(['a', 'long']), z.unknown()),
    record(LISTED, EVERY),
  ],
  'a record of any names': [z.record(z.string(), z.unknown()), record(STRING, EVERY)],
  'a union with a text': [
    z.union([z.strictObject({ a: z.string() }), z.string()]),
    first(A, STRING),
  ],
  'a union whose order says nothing': [
    z.union([z.strictObject({ a: z.string() }), z.string()]),
    { kind: 'some', of: [A, STRING] },
  ],
  'a union of one': [z.union([z.strictObject({ a: z.string() })]), first(A)],
  'a union of two that nearly do': [
    z.union([
      z.strictObject({ a: z.string() }),
      z.strictObject({ a: z.string(), c: z.null().optional() }),
    ]),
    first(A, object({ fields: fields({ a: STRING, c: NULL }, ['a']), rest: NONE })),
  ],
  'a union of one that nearly does and a check that fails': [
    z.union([z.strictObject({ a: z.string() }), z.strictObject({ a: z.string().min(5) })]),
    first(A, holding('a', text({ length: { least: 5n } }), NONE)),
  ],
  'a union of closed and whole': [
    z.union([z.strictObject({ a: z.string() }), z.looseObject({ b: z.number().int() })]),
    first(A, holding('b', WHOLE, EVERY)),
  ],
  'a union of closed and five': [
    z.union([z.strictObject({ a: z.string() }), z.looseObject({ b: z.number().min(5) })]),
    first(A, holding('b', AT_LEAST_FIVE, EVERY)),
  ],
  'a union with a record': [
    z.union([z.record(z.string().min(3), z.number()), z.null()]),
    first(record(LONG, NUMBER), NULL),
  ],
  'a choice of exactly one': [
    z.xor([z.strictObject({ a: z.string() }), z.strictObject({ c: z.string() })]),
    { kind: 'one', of: [A, holding('c', STRING, NONE)] },
  ],
  'a choice by key': [
    z.discriminatedUnion('a', [
      z.strictObject({ a: z.literal('x') }),
      z.object({ a: z.literal('y') }),
    ]),
    {
      kind: 'by-key',
      key: 'a',
      otherwise: 'refuse',
      branches: [
        { on: on('x'), shape: A },
        { on: on('y'), shape: holding('a', STRING, 'dropped') },
      ],
    },
  ],
  'a named intersection': [
    z.intersection(z.strictObject({ a: z.string() }), z.strictObject({ b: z.number() })),
    ref(REF),
  ],
  'a default': [z.strictObject({ a: z.string() }).default({ a: 'x' }), filling(A, { a: 'x' })],
  'a described object': [
    z.strictObject({ a: z.string() }).describe('said'),
    { kind: 'said', said: { description: 'said' }, of: A },
  ],
  'a checked object': [
    z.strictObject({ b: z.number() }).check(z.property('b', z.number().min(5))),
    {
      kind: 'tested',
      of: holding('b', NUMBER, NONE),
      by: object({ fields: fields({ b: AT_LEAST_FIVE }, ['b']), rest: 'unstated' }),
    },
  ],
  'an object in a closed object': [
    z.strictObject({ n: z.strictObject({ a: z.string() }) }),
    holding('n', A, NONE),
  ],
  'a stripped object in a stripped one': [
    z.object({ n: z.object({ b: z.number() }) }),
    holding('n', holding('b', NUMBER, 'dropped'), 'dropped'),
  ],
  'a list of stripped objects': [
    z.array(z.object({ a: z.string() })),
    array({ after: holding('a', STRING, 'dropped') }),
  ],
  'a list of other stripped objects': [
    z.array(z.object({ b: z.number() })),
    array({ after: holding('b', NUMBER, 'dropped') }),
  ],
  'a list of closed objects': [z.array(z.strictObject({ a: z.string() })), array({ after: A })],
};

const INSTANCES: readonly JsonValue[] = [
  {},
  { a: 'x' },
  { a: 'y', b: 7 },
  { a: 'x', b: 1 },
  { a: 'x', b: 1.5 },
  { a: 'x', b: 1, c: null },
  { a: 'x', long: 1 },
  { a: 'x', b: 7, long: 1 },
  { long: 1 },
  { long: 'q', b: 1 },
  { b: 7 },
  { a: 1, b: 'x' },
  { n: { a: 'x' } },
  { n: { a: 'x', b: 1 } },
  { n: { a: 'x', b: 1 }, a: 'x' },
  [],
  [{ a: 'x', b: 1 }],
  [{ a: 'x' }, { b: 1 }],
  'x',
  null,
];

/** What is made of a value. The order of its keys says nothing. */
type Made = { readonly made: JsonValue } | 'refused';
const REFUSED = 'refused';

/** What Zod makes of a value. An intersection whose sides cannot be joined is an error of it. */
function ofZod(schema: z.ZodType, value: JsonValue): Made {
  let parsed;
  try {
    parsed = schema.safeParse(value);
  } catch (error) {
    if (error instanceof Error && error.message.includes('Unmergable intersection')) {
      return REFUSED;
    }
    throw error;
  }
  return parsed.success ? { made: JSON.parse(JSON.stringify(parsed.data)) } : REFUSED;
}

function ofModel(shape: Shape, value: JsonValue): Made {
  const outcome = asStated(holder(shape), { present: true, value });
  return outcome.accepted && outcome.produced.present ? { made: outcome.produced.value } : REFUSED;
}

/** Each value the two differ on, with what each made of it. */
function differences(schema: z.ZodType, shape: Shape, given = INSTANCES): readonly unknown[] {
  return given.flatMap((value) => {
    const [zod, here] = [ofZod(schema, value), ofModel(shape, value)];
    return isDeepStrictEqual(zod, here) ? [] : [{ value, zod, here }];
  });
}

describe('a Zod intersection', () => {
  const sides = Object.entries(SIDES);

  it.each(sides)('%s, with each other side', (_name, [schema, shape]) => {
    expect(
      sides.flatMap(([name, [other, otherShape]]) =>
        differences(z.intersection(schema, other), together(shape, otherShape)).map(
          (difference) => [name, difference],
        ),
      ),
    ).toEqual([]);
  });

  it.each(sides)('%s, inside another intersection with each pair', (_name, [schema, shape]) => {
    const lost = sides.flatMap(([left, [second, secondShape]]) =>
      sides.flatMap(([right, [third, thirdShape]]) =>
        differences(
          z.intersection(schema, z.intersection(second, third)),
          together(shape, together(secondShape, thirdShape)),
        ).map((difference) => [left, right, difference]),
      ),
    );

    expect(lost).toEqual([]);
  });

  it('in a union, an object, a list and a record', () => {
    const joined = z.intersection(
      z.strictObject({ a: z.string() }),
      z.strictObject({ b: z.number() }),
    );
    const shape = together(A, holding('b', NUMBER, NONE));
    const lost = [
      ...differences(z.union([joined, z.unknown()]), first(shape, EVERY)),
      ...differences(z.object({ n: joined }), holding('n', shape, 'dropped')),
      ...differences(z.array(joined), array({ after: shape })),
      ...differences(z.record(z.string(), joined), record(STRING, shape)),
    ];

    expect(lost).toEqual([]);
  });
});

describe('a Zod tuple whose later positions may be absent', () => {
  const tuple = (positions: readonly Shape[], after: Shape, least: bigint): Shape =>
    array({ positions, after, length: { least } });
  const s = z.string();
  const n = z.number();
  const GIVEN: readonly JsonValue[] = [
    [],
    ['s'],
    ['s', 't'],
    ['s', 1],
    ['s', 't', 1],
    ['s', 1, 'x'],
    ['s', 1, 2],
    ['s', 't', 1, 2],
  ];
  const TUPLES: Readonly<Record<string, Side>> = {
    'one default': [z.tuple([s, n.default(5)]), tuple([STRING, filling(NUMBER, 5)], NONE, 1n)],
    'two defaults': [
      z.tuple([s, n.default(5), s.default('q')]),
      tuple([STRING, filling(NUMBER, 5), filling(STRING, 'q')], NONE, 1n),
    ],
    'a default and others after': [
      z.tuple([s, n.default(5)], s),
      tuple([STRING, filling(NUMBER, 5)], STRING, 1n),
    ],
    'a default after one that may be absent': [
      z.tuple([s, s.optional(), n.default(5)]),
      tuple([STRING, STRING, filling(NUMBER, 5)], NONE, 1n),
    ],
    'a default before one that may be absent': [
      z.tuple([s, n.default(5), s.optional()]),
      tuple([STRING, filling(NUMBER, 5), STRING], NONE, 1n),
    ],
    'none, and one that may be absent': [
      z.tuple([s, n.optional()]),
      tuple([STRING, NUMBER], NONE, 1n),
    ],
    'a default that is checked and holds': [
      z.tuple([s, n.min(5).prefault(7)]),
      tuple([STRING, filling(AT_LEAST_FIVE, 7, true)], NONE, 1n),
    ],
    'a default that is checked and does not': [
      z.tuple([s, n.min(5).prefault(1)]),
      tuple([STRING, filling(AT_LEAST_FIVE, 1, true)], NONE, 1n),
    ],
    'a default in a union': [
      z.tuple([s, z.union([n, s.default('q')])]),
      tuple([STRING, first(NUMBER, filling(STRING, 'q'))], NONE, 1n),
    ],
  };

  it.each(Object.entries(TUPLES))('with %s', (_name, [schema, shape]) => {
    expect(differences(schema, shape, GIVEN)).toEqual([]);
  });

  it('and a union that holds a default fills a key', () => {
    const schema = z.object({ k: z.union([z.number(), z.string().default('x')]) });
    const shape = object({
      fields: fields({ k: first(NUMBER, filling(STRING, 'x')) }, []),
      rest: 'dropped',
    });

    expect(differences(schema, shape, [{}, { k: 1 }, { k: 'y' }, { k: null }])).toEqual([]);
  });
});
