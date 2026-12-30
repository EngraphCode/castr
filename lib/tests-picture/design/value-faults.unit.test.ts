/**
 * Values of a shape, and steps to a place, that have no meaning: each is written by hand here,
 * and is found, or does not compile.
 */

import { describe, expect, it } from 'vitest';

import { STRING, at, named } from './build.js';
import { exactOfDouble } from './exact.js';
import { describing, one } from './fragments/build.js';
import type { Constant, NumberPart, Pattern, Shape, Step, StringPart } from './model.js';
import { faultsIn } from './root.js';
import type { StringFormat } from './types/format.js';

const A = at(named('A'));
const FOUND = { kind: 'shape', id: A } as const;

function faultsOf(shape: Shape): unknown {
  return faultsIn(describing({}, { shape: [one<'shape'>(A, shape)] }));
}

function text(string: StringPart): Shape {
  return { kind: 'by-kind', kinds: { string } };
}

function number(part: NumberPart): Shape {
  return { kind: 'by-kind', kinds: { number: part } };
}

function expression(...flags: Pattern['flags']): Pattern {
  return { dialect: 'ecma-262', source: 'a', flags };
}

describe('a format', () => {
  it('has the fields of its own meaning, and no other', () => {
    // @ts-expect-error -- only the meaning Zod gives the name has versions, and says it is Zod's
    const uuid: StringFormat = { name: 'uuid', version: 4 };
    // @ts-expect-error -- and the plain meaning has none
    const shared: StringFormat = { name: 'uuid', whose: 'shared', version: 4 };
    // @ts-expect-error -- and a pattern is of Zod's alone
    const email: StringFormat = { name: 'email', whose: 'shared', pattern: expression() };

    expect([uuid, shared, email].map(({ name }) => name)).toEqual(['uuid', 'uuid', 'email']);
  });

  it.each<[StringFormat, bigint]>([
    [{ name: 'time', whose: 'zod', precision: -1n }, -1n],
    [{ name: 'date-time', whose: 'zod', offset: true, local: false, precision: -2n }, -2n],
    [{ name: 'nanoid', whose: 'shared', length: -1n }, -1n],
    [{ name: 'nanoid', whose: 'shared', length: 0n }, 0n],
  ])('counts no less than it can: %o', (format, count) => {
    expect(faultsOf(text({ format }))).toEqual([
      { fault: 'count of no format', ...FOUND, name: format.name, count },
    ]);
  });

  it.each<StringFormat>([
    { name: 'time', whose: 'zod', precision: 0n },
    { name: 'time', whose: 'zod', precision: 'minute' },
    { name: 'time', whose: 'zod' },
    { name: 'nanoid', whose: 'shared', length: 1n },
  ])('is no fault where it counts what can be: %o', (format) => {
    expect(faultsOf(text({ format }))).toEqual([]);
  });
});

describe('a number that another is a multiple of', () => {
  const [none, below, above] = [0, -0.5, 0.5].map(exactOfDouble);

  it.each(['multipleOf', 'nearMultipleOf'] as const)('is above 0: %s', (key) => {
    const of = (value = exactOfDouble(1)): unknown => faultsOf(number({ [key]: value }));
    const found = (value: unknown): object => ({ fault: 'multiple of none', ...FOUND, of: value });

    expect(of(none)).toEqual([found(none)]);
    expect(of(below)).toEqual([found(below)]);
    expect(of(above)).toEqual([]);
  });
});

describe('the flags of a regular expression', () => {
  const places: readonly [string, (pattern: Pattern) => Shape][] = [
    ['a string', (pattern) => text({ patterns: [pattern] })],
    ['a format', (hostname) => text({ format: { name: 'url', whose: 'shared', hostname } })],
    [
      'the keys of an object',
      (pattern) => ({
        kind: 'by-kind',
        kinds: { object: { rest: 'unstated', patterns: [{ pattern, shape: STRING }] } },
      }),
    ],
  ];

  it.each(places)('are each there once, and are not both u and v: %s', (_place, within) => {
    const found = (pattern: Pattern): object => ({ fault: 'flags of none', ...FOUND, pattern });
    const [twice, both] = [expression('i', 'u', 'i'), expression('u', 'v')];

    expect(faultsOf(within(twice))).toEqual([found(twice)]);
    expect(faultsOf(within(both))).toEqual([found(both)]);
    expect(faultsOf(within(expression('v', 'i')))).toEqual([]);
  });
});

describe('a step by an index', () => {
  const held = (step: Step): unknown => {
    const id = at(named('A'), step);
    return faultsIn(describing({}, { shape: [one<'shape'>(id, STRING)] }));
  };

  it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])('is whole, from 0: %d', (index) => {
    const steps: readonly Step[] = [
      { step: 'position', index },
      { step: 'branch', index },
      { step: 'pattern', index },
      { step: 'pattern-keys', index },
      { step: 'call', index },
      { step: 'data', path: ['a', index] },
    ];

    for (const step of steps) {
      expect(held(step)).toEqual([{ fault: 'step to no place', step }]);
    }
  });

  it('is found wherever a place is said, and once', () => {
    const step: Step = { step: 'branch', index: -1 };
    const root = describing({}, { shape: [one<'shape'>(A, STRING)] });
    const record = {
      ...root.record,
      closed: [
        { in: A, steps: [step] },
        { in: A, steps: [step] },
      ],
    };

    expect(faultsIn({ ...root, record })).toEqual([{ fault: 'step to no place', step }]);
  });

  it('is no fault where it is one, and nor is data that looks like one', () => {
    const like: Constant = {
      kind: 'object',
      members: new Map([
        ['step', { kind: 'string', value: 'branch' }],
        ['index', { kind: 'number', value: exactOfDouble(-1) }],
      ]),
    };

    expect(held({ step: 'position', index: 0 })).toEqual([]);
    expect(held({ step: 'data', path: ['-1', 2] })).toEqual([]);
    expect(faultsOf({ kind: 'values', values: [like] })).toEqual([]);
  });
});
