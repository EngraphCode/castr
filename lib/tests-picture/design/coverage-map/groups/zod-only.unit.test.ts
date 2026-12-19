/**
 * P8g: the kinds only Zod has, each as a value of the model and held to Zod.
 *
 * Each row is a schema and the value a reader would build for it. Both are given the same
 * inputs, and must agree on what is accepted and on what is produced.
 */

import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import type { JsonValue } from '../../../refusals/judge.js';
import {
  DOCUMENT,
  EVERY,
  NONE,
  NUMBER,
  STRING,
  all,
  at,
  fields,
  model,
  named,
  object,
} from '../../build.js';
import { canonical } from '../../canonical.js';
import { asStated } from '../../evaluate.js';
import { constantOf, exactOfDouble } from '../../exact.js';
import type { AtLeastOne, Bare, NumberPart, Piece, Shape } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Root } from '../../root.js';
import { eachOf } from '../../shapes.js';
import { closeObjects } from '../../slice/close.js';
import { owedIn } from '../kinds.js';

import { ZOD_ONLY } from './zod-only.js';

describe('P8g: zod only', () => {
  it('owes nothing', () => {
    expect(owedIn(ZOD_ONLY)).toEqual([]);
  });
});

const only = (...values: AtLeastOne<JsonValue>): Bare => ({
  kind: 'values',
  values: eachOf(values, constantOf),
});
const numbers = (part: NumberPart): Bare => ({ kind: 'by-kind', kinds: { number: part } });
const strings = (least: bigint): Bare => ({
  kind: 'by-kind',
  kinds: { string: { length: { least } } },
});
const open = (shapes: Record<string, Shape>, required: readonly string[] = []): Bare =>
  object({ fields: fields(shapes, required), rest: EVERY });
const stripped = (shapes: Record<string, Shape>, required: readonly string[] = []): Bare =>
  object({ fields: fields(shapes, required), rest: 'dropped' });
const having = (shapes: Record<string, Shape>, required: readonly string[] = []): Bare =>
  object({ fields: fields(shapes, required) });
const orElse = (value: JsonValue, of: Bare): Bare => ({
  kind: 'absent-becomes',
  of,
  value: constantOf(value),
  checked: false,
});
const text = (stated: string): Piece => ({ piece: 'text', text: stated });
const value = (shape: Shape, presence: 'required' | 'optional' = 'required'): Piece => ({
  piece: 'value',
  shape,
  presence,
});
const template = (...pieces: AtLeastOne<Piece>): Bare => ({ kind: 'template', pieces });
const tested = (of: Shape, by: Shape): Bare => ({ kind: 'tested', of, by });

interface Row {
  readonly name: string;
  readonly zod: z.ZodType;
  readonly shape: Shape;
  readonly inputs: readonly JsonValue[];
}

const MULTIPLES = [2.03, 0.07, 0, -0.14, 0.0700001, 1, 1.0000000000000002, 1.000000000000001, 1e17];

const ROWS: readonly Row[] = [
  {
    name: 'an enum, whose entries have names',
    zod: z.enum({ Low: 'low', High: 'high', Top: 'high' }),
    shape: {
      kind: 'said',
      said: {
        entryNames: new Map([
          ['Low', constantOf('low')],
          ['High', constantOf('high')],
          ['Top', constantOf('high')],
        ]),
      },
      of: only('low', 'high'),
    },
    inputs: ['low', 'high', 'Low', 'Top', 0],
  },
  {
    name: 'a key that may be absent',
    zod: z.object({ a: z.string().exactOptional() }),
    shape: stripped({ a: STRING }),
    inputs: [{}, { a: 'x' }, { a: 1 }, { a: null }],
  },
  {
    name: 'a key that must be present, over one that need not be',
    zod: z.object({ a: z.string().optional().nonoptional() }),
    shape: stripped({ a: STRING }, ['a']),
    inputs: [{}, { a: 'x' }, { a: 1 }],
  },
  {
    name: 'a key that must be present, over a default that then never fills it',
    zod: z.object({ a: z.string().default('d').nonoptional() }),
    shape: stripped({ a: orElse('d', STRING) }, ['a']),
    inputs: [{}, { a: 'x' }, { a: 1 }],
  },
  {
    name: 'a number between bounds that no double is',
    zod: z.number().min(0.1).lt(0.3),
    shape: numbers({
      least: { value: exactOfDouble(0.1), exclusive: false },
      most: { value: exactOfDouble(0.3), exclusive: true },
    }),
    inputs: [
      0.1, 0.09999999999999999, 0.10000000000000002, 0.3, 0.29999999999999993, 0.30000000000000004,
      0.2,
    ],
  },
  {
    name: 'a multiple of 0.07, as near as doubles show',
    zod: z.number().multipleOf(0.07),
    shape: numbers({ nearMultipleOf: exactOfDouble(0.07) }),
    inputs: MULTIPLES,
  },
  {
    name: 'a multiple of 1, as near as doubles show',
    zod: z.number().multipleOf(1),
    shape: numbers({ nearMultipleOf: exactOfDouble(1) }),
    inputs: MULTIPLES,
  },
  {
    name: 'an object that is frozen',
    zod: z.object({ a: z.number() }).readonly(),
    shape: { kind: 'said', said: { frozen: true }, of: stripped({ a: NUMBER }, ['a']) },
    inputs: [{ a: 1 }, { a: 1, b: 2 }, {}],
  },
  {
    name: 'a record whose keys are a list of numbers, all of them required',
    zod: z.record(z.literal([1, 2]), z.string()),
    shape: object({ fields: fields({ '1': STRING, '2': STRING }, ['1', '2']), rest: NONE }),
    inputs: [{ '1': 'a', '2': 'b' }, { '1': 'a' }, { '1': 'a', '2': 'b', '01': 'c' }],
  },
  {
    name: 'a record whose keys are strings under a rule',
    zod: z.record(z.string().min(2), z.number()),
    shape: object({ names: strings(2n), rest: NUMBER }),
    inputs: [{ ab: 1 }, { a: 1 }, { ab: 'x' }, {}],
  },
  {
    name: 'a template of a text and a number',
    zod: z.templateLiteral([z.number(), 'px']),
    shape: template(value(NUMBER), text('px')),
    inputs: ['1px', '-1.50px', '01px', '1e3px', '+1px', '.5px', 'px', '1px ', 1],
  },
  {
    name: 'a template of a whole number',
    zod: z.templateLiteral(['v', z.int()]),
    shape: template(text('v'), value(numbers({ whole: true }))),
    inputs: ['v1', 'v1.0', 'v1.5', 'v-01', 'v', 'v99999999999999999999'],
  },
  {
    name: 'a template that can be cut in several places',
    zod: z.templateLiteral([z.string(), '-', z.string().min(2)]),
    shape: template(value(STRING), text('-'), value(strings(2n))),
    inputs: ['x-ab', 'x-a', '-a-b', 'a-b-c', 'a\n-bc', '-ab', 'ab'],
  },
  {
    name: 'a template of values that are not strings',
    zod: z.templateLiteral([z.enum(['a', 'b']), z.literal([1, true]), z.boolean(), z.null(), 5]),
    shape: template(
      value(only('a', 'b')),
      value(only(1, true)),
      value({ kind: 'by-kind', kinds: { boolean: 'any' } }),
      value({ kind: 'by-kind', kinds: { null: 'any' } }),
      text('5'),
    ),
    inputs: ['a1truenull5', 'btruefalsenull5', 'a1.0truenull5', 'a1null5', 'c1truenull5'],
  },
  {
    name: 'a template with a piece that may be left out',
    zod: z.templateLiteral(['a', z.string().min(2).optional(), 'b']),
    shape: template(text('a'), value(strings(2n), 'optional'), text('b')),
    inputs: ['ab', 'axxb', 'axb'],
  },
  {
    name: 'a template inside another',
    zod: z.templateLiteral([z.templateLiteral(['a', z.number().nullable()]), 'z']),
    shape: template(
      value(template(text('a'), value({ kind: 'by-kind', kinds: { number: 'any', null: 'any' } }))),
      text('z'),
    ),
    inputs: ['a1z', 'anullz', 'az'],
  },
  {
    name: 'a check of a property that a default fills',
    zod: z.looseObject({ a: z.string().default('dd') }).check(z.property('a', z.string().min(2))),
    shape: tested(open({ a: orElse('dd', STRING) }), having({ a: strings(2n) }, ['a'])),
    inputs: [{}, { a: 'x' }, { a: 'xy', c: 1 }],
  },
  {
    name: 'a check whose own default fills nothing',
    zod: z.looseObject({}).check(z.property('a', z.string().default('q'))),
    shape: tested(object({ rest: EVERY }), having({ a: orElse('q', STRING) })),
    inputs: [{}, { a: 'x' }, { a: 1 }],
  },
  {
    name: 'a check of several properties',
    zod: z.looseObject({}).check(z.properties({ a: z.string(), b: z.number().optional() })),
    shape: tested(object({ rest: EVERY }), having({ a: STRING, b: NUMBER }, ['a'])),
    inputs: [{ a: 'x' }, { a: 'x', b: 'y' }, { b: 1 }],
  },
];

function ofZod(schema: z.ZodType, input: JsonValue): unknown {
  const parsed = schema.safeParse(input);
  return parsed.success ? parsed.data : 'refused';
}

function ofModel(shape: Shape, input: JsonValue): unknown {
  const outcome = asStated(model(shape), { present: true, value: input });
  return outcome.accepted && outcome.produced.present ? outcome.produced.value : 'refused';
}

describe('a kind only Zod has, as a value of the model', () => {
  it.each(ROWS)('$name', ({ zod, shape, inputs }) => {
    const decided = inputs.map((input) => ofZod(zod, input));

    expect(inputs.map((input) => ofModel(shape, input))).toEqual(decided);
    expect(decided).toContain('refused');
  });

  it.each(ROWS)('$name is its own canonical form', ({ shape }) => {
    expect(canonical(shape)).toEqual(shape);
  });
});

describe('why these are kinds of their own', () => {
  it('a multiple of Zod is not an exact one', () => {
    const near = 1.0000000000000002;

    expect(ofModel(numbers({ multipleOf: exactOfDouble(1) }), near)).toBe('refused');
    expect(ofModel(numbers({ nearMultipleOf: exactOfDouble(1) }), near)).not.toBe('refused');
  });

  it('a test of what is produced is not a shape that must also hold', () => {
    const [of, by] = [open({ a: orElse('dd', STRING) }), having({ a: strings(2n) }, ['a'])];

    expect(ofModel(all(of, by), {})).toBe('refused');
    expect(ofModel(tested(of, by), {})).toEqual({ a: 'dd' });
  });

  it('a record whose keys are numbers renames them, which puts it outside the model', () => {
    expect(ofZod(z.record(z.number(), z.string()), { '01': 'a' })).toEqual({ '1': 'a' });
  });

  it('a property of a string is not one of a JSON value: its length is not in characters', () => {
    const short = z.property('length', z.number().max(1));

    expect(ofZod(z.string().check(short), '\u{1F600}')).toBe('refused');
    expect(ofZod(z.string().max(1), '\u{1F600}')).toBe('\u{1F600}');
  });
});

describe('one meaning of these kinds written two ways', () => {
  it.each<[string, Shape, Shape]>([
    [
      'texts side by side',
      template(text('a'), text(''), text('b'), value(NUMBER)),
      template(text('ab'), value(NUMBER)),
    ],
    ['a template of texts alone', template(text('a'), text('b')), only('ab')],
    ['a template of no text', template(text('')), only('')],
    ['a test that every value passes', tested(STRING, EVERY), STRING],
    [
      'a string called by itself',
      { kind: 'said', said: { entryNames: new Map([['a', constantOf('a')]]) }, of: only('a') },
      only('a'),
    ],
  ])('%s', (_name, written, one) => {
    expect(canonical(written)).toEqual(one);
  });
});

function rootOf(is: Shape): Root {
  const id = at(named('A'));
  return {
    entry: { entry: 'shape', at: id },
    definitions: {
      shape: [{ id, aliases: [], is }],
      'path-item': [],
      operation: [],
      parameter: [],
      header: [],
      body: [],
      media: [],
      response: [],
      example: [],
      follow: [],
      callback: [],
      scheme: [],
      tag: [],
    },
    resources: [{ id: DOCUMENT, dynamicAnchors: new Map() }],
    record: { written: [], places: [], closed: [], ignored: [], unsaid: [] },
  };
}

describe('a document that holds these kinds', () => {
  it('has a fault where a name is of a value that its list does not hold', () => {
    const entryNames = new Map([
      ['A', constantOf('a')],
      ['B', constantOf('b')],
    ]);
    const naming = (of: Bare): Root => rootOf({ kind: 'said', said: { entryNames }, of });
    const fault = { fault: 'names no entry', kind: 'shape', id: at(named('A')) };

    expect(faultsIn(naming(only('a', 'b')))).toEqual([]);
    expect(faultsIn(naming(orElse('a', only('a', 'b'))))).toEqual([]);
    expect(faultsIn(naming(only('a')))).toEqual([{ ...fault, name: 'B' }]);
    expect(faultsIn(naming(STRING))).toEqual([
      { ...fault, name: 'A' },
      { ...fault, name: 'B' },
    ]);
  });

  it('is closed in what is produced, and left open in the test of it', () => {
    const by = having({ a: strings(2n) }, ['a']);
    const closed = closeObjects(rootOf(tested(having({ a: STRING }), by)));

    expect(closed.ok && closed.value.root.definitions.shape[0]?.is).toEqual(
      tested(object({ fields: fields({ a: STRING }), rest: NONE }), by),
    );
  });
});
