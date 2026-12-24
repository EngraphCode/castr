/**
 * The judge is right about closing, and its samples reach what each form states.
 */

import { describe, expect, it } from 'vitest';

import { FREE_TEXTS, closeUnstated, judge } from './samples.js';

const TEXT = { type: 'string' };

const branch = (kind: string, own: string): object => ({
  type: 'object',
  properties: { kind: { type: 'string', const: kind }, [own]: TEXT },
  required: ['kind', own],
  additionalProperties: false,
});

const BESIDE = { type: 'object', oneOf: [branch('text', 'content'), branch('image', 'url')] };
const VALID = { kind: 'text', content: 'words' };

describe('closing an object that states no policy', () => {
  it('closes an object that stands alone', () => {
    const { accepts } = judge({ type: 'object', properties: { a: TEXT } }, {});

    expect([{ a: 's' }, {}, { a: 's', b: 1 }].map(accepts)).toEqual([true, true, false]);
  });

  it('accepts a valid value for `oneOf` closed objects beside `type: object`', () => {
    const { accepts } = judge(BESIDE, {});

    expect(accepts(VALID)).toBe(true);
    expect(accepts({ ...VALID, more: 1 })).toBe(false);
  });

  it('would refuse that value if it closed with `additionalProperties`', () => {
    const { accepts } = judge(BESIDE, {}, () => ({ ...BESIDE, additionalProperties: false }));

    expect(accepts(VALID)).toBe(false);
  });

  // Closing adds "no key that nothing names" to what the schema already decides, once, at
  // the outermost schema for the place. `{ a }` satisfies both open branches, so `oneOf`
  // refuses it, and closing does not change that.
  it('closes once, at the outermost schema, and does not close the branches of a choice', () => {
    const open = (key: string): object => ({ type: 'object', properties: { [key]: TEXT } });
    const choice = { oneOf: [open('a'), open('b')] };

    expect(closeUnstated(choice, {})).toEqual({ ...choice, unevaluatedProperties: false });
    expect(judge(choice, {}).accepts({ a: 's' })).toBe(false);
    const either = judge({ anyOf: choice.oneOf }, {});
    expect([{ a: 's' }, { a: 's', b: 's' }, { c: 1 }].map(either.accepts)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('closes every place inside, and leaves a stated policy and its input alone', () => {
    const inner = { type: 'object', properties: {} };
    const closed = { ...inner, unevaluatedProperties: false };
    const schema = {
      type: 'object',
      properties: {
        list: { type: 'array', items: inner },
        map: { ...inner, additionalProperties: inner },
      },
      additionalProperties: true,
    };
    const before = structuredClone(schema);

    expect(closeUnstated(schema, {})).toEqual({
      ...schema,
      properties: {
        list: { type: 'array', items: closed },
        map: { ...inner, additionalProperties: closed },
      },
    });
    expect(schema).toEqual(before);
  });

  // A stated value already says which keys it has, at every depth.
  it.each([
    ['`const`', { const: { a: 1 } }],
    ['`enum`', { enum: [{ a: 1 }, {}] }],
  ])('accepts the object a schema states whole by %s, and no other', (_name, stated) => {
    const whole = { type: 'object', ...stated };
    const components = { whole };
    const reference = { $ref: '#/components/schemas/whole' };
    const unstated = { type: 'object', properties: { b: TEXT }, required: ['b'] };

    for (const schema of [
      whole,
      reference,
      { type: 'object', oneOf: [whole, unstated] },
      { anyOf: [reference, unstated] },
    ]) {
      const { accepts } = judge(schema, components);
      expect([{ a: 1 }, { a: 1, c: 1 }, { c: 1 }].map(accepts)).toEqual([true, false, false]);
    }
  });

  it('does not close a place inside a value the schema states whole', () => {
    const inner = { type: 'object', properties: {} };
    const value = { a: { b: 1 } };
    const object = { type: 'object', properties: { a: inner }, const: value };
    const array = { type: 'array', items: inner, const: [{ b: 1 }] };

    expect(judge(object, {}).accepts(value)).toBe(true);
    expect(judge(array, {}).accepts([{ b: 1 }])).toBe(true);
  });

  it('closes the component a reference names', () => {
    const components = { 'error.A/b': { type: 'object', properties: { a: TEXT } } };
    const { accepts } = judge({ $ref: '#/components/schemas/error.A~1b' }, components);

    expect([{ a: 's' }, { b: 's' }].map(accepts)).toEqual([true, false]);
  });
});

/** Each form Oak's document uses, with values its samples must hold. */
const FORMS: readonly (readonly [string, object, readonly unknown[], readonly unknown[]])[] = [
  [
    'closed object with required keys',
    { ...branch('k', 'own') },
    [{ kind: 'k', own: 's' }],
    [{ own: 's' }, { kind: 'k' }, { kind: 'k', own: 's', unnamed: 1 }],
  ],
  [
    'closed object with optional keys',
    { type: 'object', properties: { a: TEXT, b: TEXT }, additionalProperties: false },
    [{ a: 's', b: 's' }, { a: 's' }, { b: 's' }, {}],
    [
      { a: 's', b: 's', unnamed: 1 },
      { a: null, b: 's' },
    ],
  ],
  [
    'object with no stated policy',
    { type: 'object', properties: { a: TEXT }, required: ['a'] },
    [{ a: 's' }],
    [{}, { a: 's', unnamed: 1 }],
  ],
  [
    'schema-valued extra keys',
    {
      type: 'object',
      propertyNames: TEXT,
      additionalProperties: { type: 'string', enum: ['x', 'y'] },
    },
    [{}, { unnamed: 'x' }, { unnamed: 'y' }],
    [{ unnamed: 7 }, { unnamed: 'zz' }],
  ],
  ['`oneOf` beside `type: object`', BESIDE, [{ kind: 'image', url: 's' }], [{ kind: 'text' }]],
  ['array', { type: 'array', items: TEXT }, [[], ['s'], ['s', 's']], [['s', null], {}]],
  ['`minItems`', { type: 'array', items: TEXT, minItems: 2 }, [['s', 's']], [['s'], []]],
  ['string', TEXT, ['s', '', ...FREE_TEXTS], [7, null]],
  ['`enum`', { type: 'string', enum: ['a', 'b'] }, ['a', 'b'], ['zz', 'A', 'bx', ['b']]],
  ['`const`', { type: 'string', const: 'a' }, ['a'], ['zz', 'A', 'ax', ['a']]],
  ['`uri`', { type: 'string', format: 'uri' }, ['https://example.org/a?b=c'], ['not a uri', 'zz']],
  ['number', { type: 'number' }, [1, -2.5], ['7', null]],
  ['`maximum`', { type: 'number', maximum: 100 }, [100], [101]],
  ['boolean', { type: 'boolean' }, [true, false], ['true', 7]],
  ['null', { type: 'null' }, [null], [7, 'zz']],
  ['string or null', { type: ['string', 'null'] }, ['s', null], [7]],
  ['`anyOf`', { anyOf: [{ type: 'number' }, TEXT] }, [1, 's'], [null]],
  ['`$ref`', { $ref: '#/components/schemas/named' }, ['a'], ['zz']],
];

describe('samples', () => {
  it.each(FORMS)('%s: holds accepted and refused values', (_name, schema, accepted, refused) => {
    const { samples } = judge(schema, { named: { type: 'string', enum: ['a'] } });

    for (const value of accepted) {
      expect(samples).toContainEqual({ value, accepted: true });
    }
    for (const value of refused) {
      expect(samples).toContainEqual({ value, accepted: false });
    }
  });

  it('covers the 18 forms', () => {
    expect(FORMS).toHaveLength(18);
  });

  it.each([
    ['a number', '10', 10],
    ['true', 'true', true],
    ['null', 'null', null],
  ])('tries a stated text as %s, where it reads as one', (_what, text, value) => {
    const { samples } = judge({ type: 'string', enum: [text] }, {});

    expect(samples).toContainEqual({ value, accepted: false });
  });

  it('holds texts that a change of case, of spaces, of length or of form would alter', () => {
    const changes: readonly ((text: string) => string)[] = [
      (text) => text.toLowerCase(),
      (text) => text.toUpperCase(),
      (text) => text.trimStart(),
      (text) => text.trimEnd(),
      (text) => text.slice(0, 1000),
      (text) => text.normalize('NFC'),
      (text) => [...text].filter((one) => one.length === 1).join(''),
    ];

    expect(changes.map((change) => FREE_TEXTS.some((text) => change(text) !== text))).toEqual(
      changes.map(() => true),
    );
  });

  it('reaches a value that two branches of `oneOf` accept, which it refuses', () => {
    const open = (key: string): object => ({
      type: 'object',
      properties: { [key]: TEXT },
      required: [key],
      additionalProperties: true,
    });
    const branches = [open('a'), open('b')];
    const both = { a: 's', b: 's' };

    expect(judge({ oneOf: branches }, {}).samples).toContainEqual({ value: both, accepted: false });
    expect(judge({ anyOf: branches }, {}).samples).toContainEqual({ value: both, accepted: true });
  });

  it('builds on a value the choice accepts, where its first branch overlaps another', () => {
    const choice = {
      oneOf: [
        { type: 'string', enum: ['a', 'b'] },
        { type: 'string', const: 'a' },
      ],
    };
    const { samples } = judge({ type: 'array', items: choice }, {});

    expect(samples).toContainEqual({ value: ['b'], accepted: true });
    expect(samples).toContainEqual({ value: ['b', 'a'], accepted: false });
  });
});

describe('what the judge will not judge', () => {
  const openComponent = { open: { type: 'object', properties: {} } };

  it.each([
    ['a keyword outside the forms', { allOf: [TEXT] }, 'allOf'],
    ['a keyword inside a form', { type: 'array', items: { ...TEXT, pattern: 'a' } }, 'pattern'],
    ['a type outside the forms', { type: 'integer' }, 'integer'],
    ['a format outside the forms', { type: 'string', format: 'date' }, 'date'],
    [
      'a key named `__proto__`',
      { type: 'object', properties: { ['__proto__']: TEXT } },
      '__proto__',
    ],
    ['a reference to nothing', { $ref: '#/components/schemas/none' }, 'none'],
    [
      'a choice of a component that states no policy',
      { anyOf: [{ $ref: '#/components/schemas/open' }, TEXT] },
      '#/components/schemas/open',
    ],
  ])('throws on %s, and names it', (_name, schema, named) => {
    expect(() => judge(schema, openComponent)).toThrow(named);
  });

  it('throws on a component that contains itself', () => {
    const loop = { type: 'array', items: { $ref: '#/components/schemas/loop' } };

    expect(() => judge(loop, { loop })).toThrow('contains itself');
  });

  it('throws where no sample is accepted, since agreement would then prove nothing', () => {
    const never = {
      oneOf: [
        { type: 'string', const: 'a' },
        { type: 'string', const: 'a' },
      ],
    };

    expect(() => judge(never, {}).samples).toThrow('no accepted sample');
  });
});
