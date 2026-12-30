/**
 * P8e: the two things a discriminator can be, each held to who says what it means.
 *
 * OpenAPI's is judged by Ajv, which reads the schemas as they are written. The documents are
 * those of hey-api, `3.1.x/discriminator-one-of.yaml` and `discriminator-all-of.yaml`. Zod's
 * is judged by Zod, on the unions of this repository's own fixtures and on those where the
 * key decides what a union that tries each branch would decide otherwise.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import type { JsonValue } from '../../../refusals/judge.js';
import {
  DOCUMENT,
  NONE,
  NUMBER,
  STRING,
  all,
  at,
  fields,
  model,
  named,
  object,
  ref,
} from '../../build.js';
import { canonical } from '../../canonical.js';
import { asStated } from '../../evaluate.js';
import { constantOf } from '../../exact.js';
import type { AtLeastOne, Bare, ByKey, Deciding, Shape } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Root } from '../../root.js';
import { eachOf } from '../../shapes.js';
import { closeObjects } from '../../slice/close.js';
import { writeSchema as writeJsonSchema } from '../../slice/write/json-schema/schema.js';
import { writeType } from '../../slice/write/types/schema.js';
import { writeShape as writeZod } from '../../slice/write/zod/schema.js';
import { notYetBuilt } from '../../slice/write/refusal.js';
import type { Written } from '../../slice/write/refusal.js';
import type { Scope } from '../../slice/write/zod/scope.js';
import type { Said } from '../../types/shape.js';
import { owedIn } from '../kinds.js';

import { DISCRIMINATOR } from './discriminator.js';

describe('P8e: discriminator', () => {
  it('owes nothing', () => {
    expect(owedIn(DISCRIMINATOR)).toEqual([]);
  });
});

type Hint = NonNullable<Said['discriminator']>;
type Named = NonNullable<Hint['otherwise']>;

function to(name: string): Named {
  const target = { state: 'resolved', to: at(named(name)) } as const;
  return { kind: 'reference', edge: { target } };
}

function hinted(of: Bare, hint: Omit<Hint, 'extensions'>): Shape {
  return { kind: 'said', said: { discriminator: { extensions: new Map(), ...hint } }, of };
}

const only = (...values: AtLeastOne<JsonValue>): Bare => ({
  kind: 'values',
  values: eachOf(values, constantOf),
});

const UNMAPPED: ReadonlyMap<string, Named> = new Map();

function rootOf(shapes: readonly (readonly [ReturnType<typeof at>, Shape])[]): Root {
  return {
    entry: { entry: 'shape', at: at(named('Foo')) },
    definitions: {
      shape: shapes.map(([id, is]) => ({ id, aliases: [], is })),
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

describe('a discriminator of OpenAPI', () => {
  const RAW = {
    Bar: { allOf: [{ $ref: '#/$defs/Qux' }] },
    Baz: { allOf: [{ $ref: '#/$defs/Qux' }] },
    Qux: {
      type: 'object',
      properties: { id: { type: 'string' }, type: { $ref: '#/$defs/Quux' } },
      required: ['id', 'type'],
    },
    Quux: { enum: ['Bar', 'Baz'], type: 'string' },
    Foo: {
      oneOf: [{ $ref: '#/$defs/Bar' }, { $ref: '#/$defs/Baz' }],
      discriminator: { propertyName: 'type' },
    },
    FooMapped: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } },
      discriminator: {
        propertyName: 'id',
        mapping: { bar: '#/$defs/BarMapped' },
        defaultMapping: 'BarMapped',
      },
    },
    BarMapped: {
      allOf: [
        { $ref: '#/$defs/FooMapped' },
        { type: 'object', properties: { bar: { type: 'string' } } },
      ],
    },
  };
  const SHAPES: Readonly<Record<keyof typeof RAW, Shape>> = {
    Bar: all(to('Qux')),
    Baz: all(to('Qux')),
    Qux: object({ fields: fields({ id: STRING, type: to('Quux') }, ['id', 'type']) }),
    Quux: only('Bar', 'Baz'),
    Foo: hinted({ kind: 'one', of: [to('Bar'), to('Baz')] }, { key: 'type', mapping: UNMAPPED }),
    FooMapped: hinted(object({ fields: fields({ id: STRING }, ['id']) }), {
      key: 'id',
      mapping: new Map([['bar', to('BarMapped')]]),
      otherwise: to('BarMapped'),
    }),
    BarMapped: all(to('FooMapped'), object({ fields: fields({ bar: STRING }) })),
  };
  const DEFINED = Object.entries(SHAPES).map(([name, shape]) => [at(named(name)), shape] as const);
  const VALUES: readonly JsonValue[] = [
    { id: 'a', type: 'Bar' },
    { id: 'a', type: 'neither' },
    { id: 'bar', bar: 1 },
    { id: 'bar', bar: 'b' },
    { bar: 'b' },
    'bar',
  ];

  it.each(['Foo', 'FooMapped', 'BarMapped'])('changes nothing that %s accepts', (name) => {
    const judge = new Ajv2020({ strict: false }).compile({ $ref: `#/$defs/${name}`, $defs: RAW });
    const held = model(ref(at(named(name))), DEFINED);

    expect(VALUES.map((value) => asStated(held, { present: true, value }).accepted)).toEqual(
      VALUES.map((value) => judge(value)),
    );
  });

  it('does not choose, where two branches accept, the one its key names', () => {
    const value = { id: 'a', type: 'Bar' };
    const decided: Shape = {
      kind: 'by-key',
      key: 'type',
      branches: [
        { on: [{ kind: 'string', value: 'Bar' }], shape: to('Bar') },
        { on: [{ kind: 'string', value: 'Baz' }], shape: to('Baz') },
      ],
      otherwise: 'refuse',
    };

    expect(asStated(model(SHAPES.Foo, DEFINED), { present: true, value }).accepted).toBe(false);
    expect(asStated(model(decided, DEFINED), { present: true, value }).accepted).toBe(true);
  });

  it('names schemas by edges, and one that leads nowhere is found', () => {
    const gone = at(named('Gone'));
    const hint = { key: 'id', mapping: new Map([['gone', to('Gone')]]) };
    const broken = DEFINED.map(
      ([id, shape]) => [id, id === DEFINED[4]?.[0] ? hinted(NONE, hint) : shape] as const,
    );

    expect(faultsIn(rootOf(DEFINED))).toEqual([]);
    expect(faultsIn(rootOf(broken))).toEqual([{ fault: 'dangling', kind: 'shape', to: gone }]);
  });

  it('is kept by the canonical form', () => {
    expect(canonical(SHAPES.FooMapped)).toEqual(SHAPES.FooMapped);
    expect(
      canonical(hinted({ kind: 'one', of: [STRING] }, { key: 'a', mapping: UNMAPPED })),
    ).toEqual(hinted(STRING, { key: 'a', mapping: UNMAPPED }));
  });

  it('is refused by the writers of schemas, and has no effect on a type', () => {
    const place = { definition: at(named('Foo')), steps: [] };
    const refer = (): Written<never> => notYetBuilt(place, 'a reference', 'not followed here');
    const shape = hinted(STRING, { key: 'a', mapping: UNMAPPED });
    const refusal = [
      {
        stage: 'write',
        kind: 'NOT-YET-BUILT',
        at: place,
        why: { of: 'annotations', because: 'discriminator' },
      },
    ];
    const scope: Scope = {
      write: (inner, inside) => writeZod(inner, inside, scope),
      look: () => undefined,
      refer,
    };

    expect(writeZod(shape, place, scope)).toEqual({ ok: false, error: refusal });
    expect(
      writeJsonSchema(shape, place, { refer, target: 'json-schema', look: () => undefined }),
    ).toEqual({ ok: false, error: refusal });
    expect(writeType(shape, place, refer).ok).toBe(true);
  });

  it('is told apart by a value that two branches are chosen by only where a key decides', () => {
    const on: AtLeastOne<Deciding> = [{ kind: 'absent' }];
    const twice: ByKey = {
      kind: 'by-key',
      key: 'a',
      branches: [
        { on, shape: STRING },
        { on, shape: NUMBER },
      ],
      otherwise: 'refuse',
    };
    const id = at(named('Foo'));

    expect(faultsIn(rootOf([[id, { kind: 'not', of: twice }]]))).toEqual([
      { fault: 'chosen twice', kind: 'shape', id, key: 'a', on: { kind: 'absent' } },
    ]);
  });
});

/** What a branch is chosen by: each value, and the absence of the key as `undefined`. */
function on(
  ...values: AtLeastOne<string | number | boolean | null | undefined>
): ByKey['branches'][number]['on'] {
  return eachOf(values, (value): Deciding => {
    const stated = value === undefined ? undefined : constantOf(value);
    return stated === undefined || stated.kind === 'array' || stated.kind === 'object'
      ? { kind: 'absent' }
      : stated;
  });
}

function decided(
  key: string,
  branches: ByKey['branches'],
  otherwise: ByKey['otherwise'] = 'refuse',
): Shape {
  return { kind: 'by-key', key, branches, otherwise };
}

const strict = (shapes: Record<string, Shape>, required: readonly string[]): Shape =>
  object({ fields: fields(shapes, required), rest: NONE });
const stripped = (shapes: Record<string, Shape>, required: readonly string[]): Shape =>
  object({ fields: fields(shapes, required), rest: 'dropped' });
const orElse = (value: JsonValue, of: Bare): Shape => ({
  kind: 'absent-becomes',
  of,
  value: constantOf(value),
  checked: false,
});

interface Row {
  readonly name: string;
  readonly zod: z.ZodType;
  readonly shape: Shape;
  readonly inputs: readonly JsonValue[];
}

const zDefaulted = [
  z.object({ k: z.literal('a').default('a'), n: z.number() }),
  z.object({ k: z.literal('b').default('b'), n: z.number() }),
] as const;
const DEFAULTED: ByKey['branches'] = [
  { on: on('a'), shape: stripped({ k: orElse('a', only('a')), n: NUMBER }, ['n']) },
  { on: on('b'), shape: stripped({ k: orElse('b', only('b')), n: NUMBER }, ['n']) },
];
const OF_DEFAULTED: readonly JsonValue[] = [{ n: 1 }, { k: 'a', n: 1, z: 1 }, { k: 'b', n: 1 }, {}];

const zInner = z.discriminatedUnion('j', [
  z.strictObject({ k: z.literal('a'), j: z.literal(1) }),
  z.strictObject({ k: z.literal('a'), j: z.literal([true, null]) }),
]);
const INNER = decided('j', [
  { on: on(1), shape: strict({ k: only('a'), j: only(1) }, ['k', 'j']) },
  { on: on(true, null), shape: strict({ k: only('a'), j: only(true, null) }, ['k', 'j']) },
]);

const ROWS: readonly Row[] = [
  {
    name: 'the discriminated union of the fixtures',
    zod: z.discriminatedUnion('type', [
      z.strictObject({ type: z.literal('success'), data: z.string() }),
      z.strictObject({ type: z.literal('error'), message: z.string() }),
    ]),
    shape: decided('type', [
      {
        on: on('success'),
        shape: strict({ type: only('success'), data: STRING }, ['type', 'data']),
      },
      {
        on: on('error'),
        shape: strict({ type: only('error'), message: STRING }, ['type', 'message']),
      },
    ]),
    inputs: [
      { type: 'success', data: 'd' },
      { type: 'success', message: 'm' },
      { type: 'error', message: 'm' },
      { type: 'other', data: 'd' },
      { data: 'd' },
      ['success'],
      null,
      'success',
    ],
  },
  {
    name: 'a key with a default in two branches, whose absence then chooses neither',
    zod: z.discriminatedUnion('k', zDefaulted),
    shape: decided('k', DEFAULTED),
    inputs: OF_DEFAULTED,
  },
  {
    name: 'the same, with each branch tried where the key chooses none',
    zod: z.discriminatedUnion('k', zDefaulted, { unionFallback: true }),
    shape: decided('k', DEFAULTED, 'the first that accepts'),
    inputs: OF_DEFAULTED,
  },
  {
    name: 'a key with a default in one branch, which its absence chooses',
    zod: z.discriminatedUnion('k', [zDefaulted[0], z.object({ k: z.literal('b') })]),
    shape: decided('k', [
      {
        on: on('a', undefined),
        shape: stripped({ k: orElse('a', only('a')), n: NUMBER }, ['n']),
      },
      { on: on('b'), shape: stripped({ k: only('b') }, ['k']) },
    ]),
    inputs: OF_DEFAULTED,
  },
  {
    name: 'a branch chosen by the absence of the key',
    zod: z.discriminatedUnion('k', [
      z.object({ k: z.literal('a').optional() }),
      z.object({ k: z.literal('b') }),
    ]),
    shape: decided('k', [
      { on: on('a', undefined), shape: stripped({ k: only('a') }, []) },
      { on: on('b'), shape: stripped({ k: only('b') }, ['k']) },
    ]),
    inputs: [{}, { k: 'a' }, { k: 'b' }, { k: null }],
  },
  {
    name: 'two branches that would each take its absence, which then chooses neither',
    zod: z.discriminatedUnion('k', [
      z.object({ k: z.literal('a').optional() }),
      z.object({ k: z.literal('b').optional() }),
    ]),
    shape: decided('k', [
      { on: on('a'), shape: stripped({ k: only('a') }, []) },
      { on: on('b'), shape: stripped({ k: only('b') }, []) },
    ]),
    inputs: [{}, { k: 'a' }, { k: 'b' }],
  },
  {
    name: 'one inside another, by values that are not strings',
    zod: z.discriminatedUnion('k', [zInner, z.strictObject({ k: z.literal('b') })]),
    shape: decided('k', [
      { on: on('a'), shape: INNER },
      { on: on('b'), shape: strict({ k: only('b') }, ['k']) },
    ]),
    inputs: [
      { k: 'a', j: 1 },
      { k: 'a', j: true },
      { k: 'a', j: null },
      { k: 'a', j: '1' },
      { k: 'b' },
      { k: 'b', j: 1 },
    ],
  },
  {
    name: 'a side of an intersection, whose branch refuses no key the other side has',
    zod: z.intersection(zInner, z.strictObject({ k: z.string(), m: z.number() })),
    shape: {
      kind: 'all',
      of: [INNER, strict({ k: STRING, m: NUMBER }, ['k', 'm'])],
      unknownKeys: 'together',
    },
    inputs: [
      { k: 'a', j: 1, m: 1 },
      { k: 'a', j: 1 },
      { k: 'a', j: 1, m: 1, z: 1 },
    ],
  },
];

function ofZod(schema: z.ZodType, input: JsonValue): unknown {
  const parsed = schema.safeParse(input);
  return parsed.success ? parsed.data : 'refused';
}

function ofModel(shape: Shape, value: JsonValue): unknown {
  const outcome = asStated(model(shape), { present: true, value });
  return outcome.accepted && outcome.produced.present ? outcome.produced.value : 'refused';
}

describe('a choice of Zod that one key decides', () => {
  it.each(ROWS)('$name', ({ zod, shape, inputs }) => {
    expect(inputs.map((input) => ofModel(shape, input))).toEqual(
      inputs.map((input) => ofZod(zod, input)),
    );
  });

  it.each(ROWS)(
    '$name answers as before in its canonical form, which is one',
    ({ shape, inputs }) => {
      const once = canonical(shape);

      expect(canonical(once)).toEqual(once);
      expect(inputs.map((input) => ofModel(once, input))).toEqual(
        inputs.map((input) => ofModel(shape, input)),
      );
    },
  );

  it('is one value however its branches are put in order, unless each is tried in turn', () => {
    const one = { on: on('a', 'b'), shape: stripped({ k: STRING }, ['k']) };
    const other = { on: on('c'), shape: stripped({ k: STRING, n: NUMBER }, ['k']) };
    const turned = { ...one, on: on('b', 'a') };
    const tried = (branches: ByKey['branches']): Shape => ({
      kind: 'by-key',
      key: 'k',
      branches,
      otherwise: 'the first that accepts',
    });

    expect(canonical(decided('k', [other, turned]))).toEqual(canonical(decided('k', [one, other])));
    expect(canonical(tried([other, one]))).not.toEqual(canonical(tried([one, other])));
  });

  it('is not a union of the same branches, which takes a value the key refuses', () => {
    const [first, second] = DEFAULTED.map((branch) => branch.shape);
    const tried: Shape = { kind: 'first', of: [first ?? NONE, second ?? NONE] };

    expect(ofZod(z.discriminatedUnion('k', zDefaulted), { n: 1 })).toBe('refused');
    expect(ofZod(z.union(zDefaulted), { n: 1 })).toEqual({ k: 'a', n: 1 });
    expect(ofModel(tried, { n: 1 })).toEqual({ k: 'a', n: 1 });
  });

  it('has its branches put in canonical form', () => {
    const wrapped = decided('k', [
      { on: on('b'), shape: all(object({ fields: fields({ k: STRING }, ['k']) })) },
    ]);

    expect(canonical(wrapped)).toEqual(
      decided('k', [{ on: on('b'), shape: object({ fields: fields({ k: STRING }, ['k']) }) }]),
    );
  });

  it('is closed branch by branch, for the branch that is chosen decides alone', () => {
    const open = object({ fields: fields({ k: only('a'), n: NUMBER }, ['k']) });
    const closed = object({ fields: fields({ k: only('a'), n: NUMBER }, ['k']), rest: NONE });
    const definition = at(named('Foo'));
    const before = rootOf([[definition, decided('k', [{ on: on('a'), shape: open }])]]);
    const after = closeObjects(before);

    expect(after.ok && after.value.root.definitions.shape[0]?.is).toEqual(
      decided('k', [{ on: on('a'), shape: closed }]),
    );
    expect(after.ok && after.value.places).toEqual([
      { definition, steps: [{ step: 'branch', index: 0 }] },
    ]);
    expect(
      closeObjects(
        rootOf([
          [definition, decided('k', [{ on: on('a'), shape: open }], 'the first that accepts')],
        ]),
      ).ok,
    ).toBe(false);
  });
});
