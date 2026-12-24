/**
 * One example of each construct of Zod, and what its definition holds.
 *
 * The definition is all a reader may read, so each example says the whole of it. A part
 * inside another is shown as what its own definition holds.
 */

import { expect } from 'vitest';

import { isPart, type Stated, type Zod } from './versions.js';

/** One example: its name, how it is made, and what its definition holds. */
export type Construct = readonly [string, (zod: Zod) => Stated, object];

/** Stands for a function in what a definition holds: that it is there is all that is read. */
const CODE = 'code';

/**
 * What a part's definition holds, as data. A field Zod leaves undefined is not shown, and
 * neither is `when`: Zod sets one on its own checks, so it says nothing of the author's.
 */
export function saidBy(part: Stated): object {
  return plainFields(part._zod.def);
}

function plainFields(fields: object): object {
  return Object.fromEntries(
    Object.entries(fields)
      .filter(([name, value]: [string, unknown]) => name !== 'when' && value !== undefined)
      .map(([name, value]: [string, unknown]) => [name, plain(value)]),
  );
}

function plain(value: unknown): unknown {
  if (isPart(value)) {
    return saidBy(value);
  }
  if (typeof value === 'function') {
    return CODE;
  }
  if (Array.isArray(value)) {
    return value.map(plain);
  }
  return typeof value === 'object' && value !== null && !(value instanceof RegExp)
    ? plainFields(value)
    : value;
}

const PATTERN: unknown = expect.any(RegExp);
const STRING = { type: 'string' };
const NUMBER = { type: 'number', checks: [] };
const PRINTS = { check: 'string_format', pattern: PATTERN };

const text = (...checks: readonly object[]): object => ({ type: 'string', checks });
const number = (...checks: readonly object[]): object => ({ type: 'number', checks });
const around = (type: string, inner: object = STRING): object => ({ type, innerType: inner });
const format = (name: string, more: object = { pattern: PATTERN }): object => ({
  type: 'string',
  check: 'string_format',
  format: name,
  abort: false,
  ...more,
});
/** A format of `z.iso`, and one made by a function, state no `abort`. */
const bareFormat = (name: string, more: object = {}): object => ({
  type: 'string',
  ...PRINTS,
  format: name,
  ...more,
});
const numberFormat = (type: string, check: string, name: string): object => ({
  type,
  check,
  format: name,
  abort: false,
});

const STRINGS: readonly Construct[] = [
  ['string', (z) => z.string(), STRING],
  ['min', (z) => z.string().min(1), text({ check: 'min_length', minimum: 1 })],
  ['max', (z) => z.string().max(3), text({ check: 'max_length', maximum: 3 })],
  ['length', (z) => z.string().length(2), text({ check: 'length_equals', length: 2 })],
  [
    'min that ends the checks',
    (z) => z.string().min(1, { abort: true }),
    text({ check: 'min_length', minimum: 1, abort: true }),
  ],
  [
    'regex',
    (z) => z.string().regex(/^a/i),
    text({ check: 'string_format', format: 'regex', pattern: /^a/i }),
  ],
  [
    'includes',
    (z) => z.string().includes('a', { position: 2 }),
    text({ ...PRINTS, format: 'includes', includes: 'a', position: 2 }),
  ],
  [
    'startsWith',
    (z) => z.string().startsWith('a.'),
    text({ ...PRINTS, format: 'starts_with', prefix: 'a.' }),
  ],
  [
    'endsWith',
    (z) => z.string().endsWith('b'),
    text({ ...PRINTS, format: 'ends_with', suffix: 'b' }),
  ],
  ['lowercase', (z) => z.string().lowercase(), text({ ...PRINTS, format: 'lowercase' })],
  ['uppercase', (z) => z.string().uppercase(), text({ ...PRINTS, format: 'uppercase' })],
  ['templateLiteral', (z) => z.templateLiteral(['a']), { type: 'template_literal', parts: ['a'] }],
];

const FORMATS: readonly Construct[] = [
  ['email', (z) => z.email(), format('email')],
  ['uuid', (z) => z.uuid(), format('uuid')],
  ['uuidv4', (z) => z.uuidv4(), format('uuid', { version: 'v4', pattern: PATTERN })],
  ['uuidv6', (z) => z.uuidv6(), format('uuid', { version: 'v6', pattern: PATTERN })],
  ['uuidv7', (z) => z.uuidv7(), format('uuid', { version: 'v7', pattern: PATTERN })],
  ['guid', (z) => z.guid(), format('guid')],
  ['url', (z) => z.url(), format('url', {})],
  [
    'url with options',
    (z) => z.url({ protocol: /^https$/, normalize: true }),
    format('url', { protocol: /^https$/, normalize: true }),
  ],
  [
    'iso.datetime',
    (z) => z.iso.datetime({ offset: true, precision: 3 }),
    bareFormat('datetime', { offset: true, local: false, precision: 3 }),
  ],
  ['iso.date', (z) => z.iso.date(), bareFormat('date')],
  ['iso.time', (z) => z.iso.time(), bareFormat('time', { precision: null })],
  ['iso.duration', (z) => z.iso.duration(), bareFormat('duration')],
  ['ipv4', (z) => z.ipv4(), format('ipv4')],
  ['ipv6', (z) => z.ipv6(), format('ipv6')],
  ['cidrv4', (z) => z.cidrv4(), format('cidrv4')],
  ['cidrv6', (z) => z.cidrv6(), format('cidrv6')],
  ['mac', (z) => z.mac(), format('mac')],
  ['base64', (z) => z.base64(), format('base64')],
  ['base64url', (z) => z.base64url(), format('base64url')],
  ['e164', (z) => z.e164(), format('e164')],
  ['creditCard', (z) => z.creditCard(), format('credit_card')],
  ['jwt', (z) => z.jwt(), format('jwt', {})],
  ['emoji', (z) => z.emoji(), format('emoji')],
  ['nanoid', (z) => z.nanoid(), format('nanoid')],
  ['cuid', (z) => z.cuid(), format('cuid')],
  ['cuid2', (z) => z.cuid2(), format('cuid2')],
  ['ulid', (z) => z.ulid(), format('ulid')],
  ['xid', (z) => z.xid(), format('xid')],
  ['ksuid', (z) => z.ksuid(), format('ksuid')],
  ['hostname', (z) => z.hostname(), bareFormat('hostname', { fn: CODE })],
  ['hex', (z) => z.hex(), bareFormat('hex', { fn: CODE })],
  [
    'stringFormat with a pattern',
    (z) => z.stringFormat('mine', /^m/),
    { type: 'string', check: 'string_format', format: 'mine', pattern: /^m/, fn: CODE },
  ],
  [
    'stringFormat with a function',
    (z) => z.stringFormat('mine', () => true),
    { type: 'string', check: 'string_format', format: 'mine', fn: CODE },
  ],
];

const HASHES: readonly Construct[] = (
  ['md5', 'sha1', 'sha256', 'sha384', 'sha512'] as const
).flatMap((algorithm) =>
  (['hex', 'base64', 'base64url'] as const).map((enc): Construct => {
    const name = `${algorithm}_${enc}`;
    return [`hash ${name}`, (z) => z.hash(algorithm, { enc }), bareFormat(name, { fn: CODE, enc })];
  }),
);

const NUMBERS: readonly Construct[] = [
  ['number', (z) => z.number(), NUMBER],
  [
    'gt and lte',
    (z) => z.number().gt(1).lte(5),
    number(
      { check: 'greater_than', value: 1, inclusive: false },
      { check: 'less_than', value: 5, inclusive: true },
    ),
  ],
  ['multipleOf', (z) => z.number().multipleOf(0.1), number({ check: 'multiple_of', value: 0.1 })],
  ['int', (z) => z.int(), numberFormat('number', 'number_format', 'safeint')],
  ['int32', (z) => z.int32(), numberFormat('number', 'number_format', 'int32')],
  ['uint32', (z) => z.uint32(), numberFormat('number', 'number_format', 'uint32')],
  ['float32', (z) => z.float32(), numberFormat('number', 'number_format', 'float32')],
  ['float64', (z) => z.float64(), numberFormat('number', 'number_format', 'float64')],
  ['int64', (z) => z.int64(), numberFormat('bigint', 'bigint_format', 'int64')],
  ['uint64', (z) => z.uint64(), numberFormat('bigint', 'bigint_format', 'uint64')],
  ['coerce.number', (z) => z.coerce.number(), { ...NUMBER, coerce: true }],
];

const PLAIN: readonly Construct[] = [
  ['any', (z) => z.any(), { type: 'any' }],
  ['bigint', (z) => z.bigint(), { type: 'bigint' }],
  ['boolean', (z) => z.boolean(), { type: 'boolean' }],
  ['coerce.date', (z) => z.coerce.date(), { type: 'date', coerce: true }],
  ['date', (z) => z.date(), { type: 'date' }],
  ['file', (z) => z.file(), { type: 'file' }],
  ['nan', (z) => z.nan(), { type: 'nan' }],
  ['never', (z) => z.never(), { type: 'never' }],
  ['null', (z) => z.null(), { type: 'null' }],
  ['symbol', (z) => z.symbol(), { type: 'symbol' }],
  ['undefined', (z) => z.undefined(), { type: 'undefined' }],
  ['unknown', (z) => z.unknown(), { type: 'unknown' }],
  ['void', (z) => z.void(), { type: 'void' }],
  ['literal', (z) => z.literal(['a', 1, null]), { type: 'literal', values: ['a', 1, null] }],
  [
    'literal outside JSON',
    (z) => z.literal([1n, undefined]),
    { type: 'literal', values: [1n, undefined] },
  ],
  ['enum', (z) => z.enum({ A: 'a', B: 1 }), { type: 'enum', entries: { A: 'a', B: 1 } }],
];

const A = { a: STRING };
const KEYED = { type: 'object', shape: A };

const HOLDERS: readonly Construct[] = [
  ['array', (z) => z.array(z.string()), { type: 'array', element: STRING }],
  [
    'array with a length',
    (z) => z.array(z.string()).min(1).max(2),
    {
      type: 'array',
      element: STRING,
      checks: [
        { check: 'min_length', minimum: 1 },
        { check: 'max_length', maximum: 2 },
      ],
    },
  ],
  ['tuple', (z) => z.tuple([z.string()]), { type: 'tuple', items: [STRING], rest: null }],
  [
    'tuple with a rest',
    (z) => z.tuple([z.string()], z.number()),
    { type: 'tuple', items: [STRING], rest: NUMBER },
  ],
  ['object', (z) => z.object({ a: z.string() }), KEYED],
  [
    'strictObject',
    (z) => z.strictObject({ a: z.string() }),
    { ...KEYED, catchall: { type: 'never' } },
  ],
  [
    'looseObject',
    (z) => z.looseObject({ a: z.string() }),
    { ...KEYED, catchall: { type: 'unknown' } },
  ],
  [
    'catchall',
    (z) => z.object({ a: z.string() }).catchall(z.number()),
    { ...KEYED, catchall: NUMBER },
  ],
  [
    'record',
    (z) => z.record(z.string(), z.number()),
    { type: 'record', keyType: STRING, valueType: NUMBER },
  ],
  [
    'partialRecord',
    (z) => z.partialRecord(z.enum({ a: 'a' }), z.number()),
    {
      type: 'record',
      keyType: { type: 'enum', entries: { a: 'a' } },
      valueType: NUMBER,
      partial: true,
    },
  ],
  [
    'looseRecord',
    (z) => z.looseRecord(z.string(), z.number()),
    { type: 'record', keyType: STRING, valueType: NUMBER, mode: 'loose' },
  ],
  [
    'map',
    (z) => z.map(z.string(), z.number()),
    { type: 'map', keyType: STRING, valueType: NUMBER },
  ],
  ['set', (z) => z.set(z.string()), { type: 'set', valueType: STRING }],
];

const CHOICES: readonly Construct[] = [
  ['union', (z) => z.union([z.string(), z.number()]), { type: 'union', options: [STRING, NUMBER] }],
  [
    'xor',
    (z) => z.xor([z.string(), z.number()]),
    { type: 'union', options: [STRING, NUMBER], inclusive: false },
  ],
  [
    'discriminatedUnion',
    (z) => z.discriminatedUnion('k', [z.object({ k: z.literal(['a']) })]),
    {
      type: 'union',
      options: [{ type: 'object', shape: { k: { type: 'literal', values: ['a'] } } }],
      discriminator: 'k',
      inclusive: false,
    },
  ],
  [
    'intersection',
    (z) => z.intersection(z.string(), z.number()),
    { type: 'intersection', left: STRING, right: NUMBER },
  ],
];

const WRAPPERS: readonly Construct[] = [
  ['optional', (z) => z.string().optional(), around('optional')],
  ['exactOptional', (z) => z.string().exactOptional(), around('optional')],
  ['nullable', (z) => z.string().nullable(), around('nullable')],
  ['nullish', (z) => z.string().nullish(), around('optional', around('nullable'))],
  [
    'nonoptional',
    (z) => z.nonoptional(z.string().optional()),
    around('nonoptional', around('optional')),
  ],
  ['readonly', (z) => z.string().readonly(), around('readonly')],
  ['default', (z) => z.string().default('x'), { ...around('default'), defaultValue: 'x' }],
  ['prefault', (z) => z.string().prefault('x'), { ...around('prefault'), defaultValue: 'x' }],
  ['catch', (z) => z.string().catch('x'), { ...around('catch'), catchValue: CODE }],
  ['success', (z) => z.success(z.string()), around('success')],
  ['promise', (z) => z.promise(z.string()), around('promise')],
  ['lazy', (z) => z.lazy(() => z.string()), { type: 'lazy', getter: CODE }],
  ['json', (z) => z.json(), { type: 'lazy', getter: CODE }],
];

const CUSTOM = { type: 'custom', check: 'custom', fn: CODE };
const TRANSFORM = { type: 'transform', transform: CODE };
const CHANGE = { check: 'overwrite', tx: CODE };
const PIPED = { type: 'pipe', transform: CODE, reverseTransform: CODE };

const CODED: readonly Construct[] = [
  ['refine', (z) => z.string().refine(() => true), text(CUSTOM)],
  ['superRefine', (z) => z.string().superRefine(() => undefined), text({ check: 'custom' })],
  ['custom', (z) => z.custom(() => true), { ...CUSTOM, abort: true }],
  ['instanceof', (z) => z.instanceof(Date), { ...CUSTOM, abort: true }],
  ['overwrite', (z) => z.string().overwrite((value) => value), text(CHANGE)],
  ['trim', (z) => z.string().trim(), text(CHANGE)],
  ['normalize', (z) => z.string().normalize(), text(CHANGE)],
  ['toLowerCase', (z) => z.string().toLowerCase(), text(CHANGE)],
  ['toUpperCase', (z) => z.string().toUpperCase(), text(CHANGE)],
  ['slugify', (z) => z.slugify(), CHANGE],
  [
    'transform',
    (z) => z.string().transform((value) => value),
    { type: 'pipe', in: STRING, out: TRANSFORM },
  ],
  ['pipe', (z) => z.string().pipe(z.string()), { type: 'pipe', in: STRING, out: STRING }],
  [
    'preprocess',
    (z) => z.preprocess((value) => value, z.string()),
    { type: 'pipe', in: TRANSFORM, out: STRING },
  ],
  ['stringbool', (z) => z.stringbool(), { ...PIPED, in: STRING, out: { type: 'boolean' } }],
  [
    'function',
    (z) => z.function(),
    {
      type: 'function',
      input: { type: 'array', element: { type: 'unknown' } },
      output: { type: 'unknown' },
    },
  ],
];

const CHECKS: readonly Construct[] = [
  ['minSize', (z) => z.minSize(1), { check: 'min_size', minimum: 1 }],
  ['maxSize', (z) => z.maxSize(1), { check: 'max_size', maximum: 1 }],
  ['size', (z) => z.size(1), { check: 'size_equals', size: 1 }],
  ['mime', (z) => z.mime(['a/b']), { check: 'mime_type', mime: ['a/b'] }],
  [
    'property',
    (z) => z.property('a', z.string()),
    { check: 'property', property: 'a', schema: STRING },
  ],
  ['describe as a check', (z) => z.describe('words'), { check: 'describe' }],
  ['meta as a check', (z) => z.meta({ title: 'words' }), { check: 'meta' }],
];

/** Every example, in both versions of Zod. */
export const CONSTRUCTS: readonly Construct[] = [
  ...STRINGS,
  ...FORMATS,
  ...HASHES,
  ...NUMBERS,
  ...PLAIN,
  ...HOLDERS,
  ...CHOICES,
  ...WRAPPERS,
  ...CODED,
  ...CHECKS,
];
