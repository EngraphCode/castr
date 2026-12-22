/**
 * What Zod says of the keys of a record, of the flags of a regular expression and of a format
 * tested by an expression of its caller's, as values of the prototype, held to Zod.
 */

import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import type { JsonValue } from '../refusals/judge.js';

import { EVERY, NONE, NUMBER, STRING, at, model, named, object, ref } from './build.js';
import { canonical } from './canonical.js';
import { asStated } from './evaluate.js';
import { constantOf } from './exact.js';
import type { Bare, Pattern, Shape, StringPart } from './model.js';
import { referredToBy } from './slice/referred.js';
import type { PatternedFormat } from './types/format.js';

const NAMED = at(named('Key'));

function expression(source: string, ...flags: Pattern['flags']): Pattern {
  return { dialect: 'ecma-262', source, flags };
}

function text(part: StringPart): Bare {
  return { kind: 'by-kind', kinds: { string: part } };
}

function zodSays(schema: z.ZodType, value: JsonValue): JsonValue | 'refused' {
  const parsed = schema.safeParse(value);
  return parsed.success ? JSON.parse(JSON.stringify(parsed.data)) : 'refused';
}

function modelSays(shape: Shape, value: JsonValue): JsonValue | 'refused' {
  const outcome = asStated(model(shape, [[NAMED, text({ length: { least: 3n } })]]), {
    present: true,
    value,
  });
  return outcome.accepted && outcome.produced.present ? outcome.produced.value : 'refused';
}

const LONG = text({ length: { least: 3n } });
const AB: Shape = { kind: 'values', values: [constantOf('a'), constantOf('b')] };
const FIVE: Shape = {
  kind: 'absent-becomes',
  of: NUMBER,
  value: constantOf(5),
  checked: false,
};

interface Row {
  readonly name: string;
  readonly zod: z.ZodType;
  readonly shape: Shape;
  readonly inputs: readonly JsonValue[];
}

const ROWS: readonly Row[] = [
  {
    name: 'a loose record whose keys are long',
    zod: z.looseRecord(z.string().min(3), z.number()),
    shape: object({ patterns: [{ keys: LONG, shape: NUMBER }], rest: EVERY }),
    inputs: [{ abc: 1, b: 'q' }, { abc: 'q' }, {}],
  },
  {
    name: 'a loose record whose keys are of a named shape',
    zod: z.looseRecord(z.string().min(3), z.number()),
    shape: object({ patterns: [{ keys: ref(NAMED), shape: NUMBER }], rest: EVERY }),
    inputs: [{ abc: 1, b: 'q' }, { abc: 'q' }],
  },
  {
    name: 'a partial record over an enum, whose default fills no absent key',
    zod: z.partialRecord(z.enum(['a', 'b']), z.number().default(5)),
    shape: object({ patterns: [{ keys: AB, shape: FIVE }], rest: NONE }),
    inputs: [{}, { a: 1 }, { a: 'q' }, { c: 1 }],
  },
  {
    name: 'a partial record over a union of keys',
    zod: z.partialRecord(z.union([z.literal('a'), z.string().min(3)]), z.number()),
    shape: object({
      patterns: [
        {
          keys: { kind: 'first', of: [{ kind: 'values', values: [constantOf('a')] }, LONG] },
          shape: NUMBER,
        },
      ],
      rest: NONE,
    }),
    inputs: [{ a: 1, abc: 2 }, { b: 1 }],
  },
  {
    name: 'an expression that is sticky, which a text must match from its start',
    zod: z.string().regex(/a/y),
    shape: text({ patterns: [expression('a', 'y')] }),
    inputs: ['a', 'ab', 'ba'],
  },
];

describe('what Zod says of keys and of expressions', () => {
  it.each(ROWS)('$name', ({ zod, shape, inputs }) => {
    const says = inputs.map((input) => zodSays(zod, input));

    expect(says).toContain('refused');
    expect(inputs.map((input) => modelSays(shape, input))).toEqual(says);
    expect(inputs.map((input) => modelSays(canonical(shape), input))).toEqual(says);
  });
});

describe('a name of Zod’s beside the expression that decides', () => {
  const pattern = /^\S+@x$/;
  const ZOD: Readonly<Record<PatternedFormat, z.ZodType>> = {
    cuid: z.cuid({ pattern }),
    cuid2: z.cuid2({ pattern }),
    duration: z.iso.duration({ pattern }),
    e164: z.e164({ pattern }),
    email: z.email({ pattern }),
    emoji: z.emoji({ pattern }),
    ksuid: z.ksuid({ pattern }),
    ulid: z.ulid({ pattern }),
    xid: z.xid({ pattern }),
  };
  const NAMES = [
    'cuid',
    'cuid2',
    'duration',
    'e164',
    'email',
    'emoji',
    'ksuid',
    'ulid',
    'xid',
  ] as const;

  // `a..b@x` is no email, and none of the others either: the expression alone is asked.
  it.each(NAMES)('%s', (name) => {
    const shape = text({
      format: { name, whose: 'zod', pattern: expression(String.raw`^\S+@x$`) },
    });
    const inputs = ['a..b@x', 'a@b.org', 'P1D', ''];
    const says = inputs.map((input) => zodSays(ZOD[name], input));

    expect(says).toEqual(['a..b@x', 'refused', 'refused', 'refused']);
    expect(inputs.map((input) => modelSays(shape, input))).toEqual(says);
  });
});

describe('keys matched by a shape have one form', () => {
  const X = expression('^x-');
  const byPattern = object({ patterns: [{ pattern: X, shape: NUMBER }] });
  const byShape = (keys: Shape): Shape => object({ patterns: [{ keys, shape: NUMBER }] });

  it.each<[string, Shape]>([
    ['that states one expression', text({ patterns: [X] })],
    ['the same, of a composition of one', { kind: 'all', of: [text({ patterns: [X] })] }],
    [
      'the same, that takes numbers too, which no key is',
      { kind: 'by-kind', kinds: { string: { patterns: [X], length: {} }, number: 'any' } },
    ],
  ])('a shape %s is that expression', (_what, keys) => {
    expect(canonical(byShape(keys))).toEqual(canonical(byPattern));
  });

  it.each<[string, Shape]>([
    ['a length beside it', text({ patterns: [X], length: { least: 3n } })],
    ['two expressions', text({ patterns: [X, expression('a')] })],
    ['a format', text({ format: { name: 'email', whose: 'shared' } })],
    ['a word said of it', { kind: 'said', said: { title: 'A' }, of: text({ patterns: [X] }) }],
    ['a list of values', AB],
  ])('a shape that says more stays a shape: %s', (_what, keys) => {
    expect(canonical(byShape(keys))).toEqual(byShape(keys));
  });

  it.each<[string, Shape]>([
    ['no value', NONE],
    ['no string', NUMBER],
  ])('a shape that takes %s matches no key', (_what, keys) => {
    expect(canonical(byShape(keys))).toEqual(byShape(NONE));
  });

  it('every value and every string are one shape of keys', () => {
    expect(canonical(byShape(EVERY))).toEqual(canonical(byShape(STRING)));
  });

  it('and a shape it refers to is referred to by the whole', () => {
    expect(referredToBy(byShape(ref(NAMED)))).toEqual([NAMED]);
  });
});
