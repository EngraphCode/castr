/**
 * Formats as values: one meaning is one value, two meanings never share one, and a name
 * that decides nothing is said of a shape and refuses nothing.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import type { JsonValue } from '../refusals/judge.js';

import { ANY, EVERY, model } from './build.js';
import { canonical } from './canonical.js';
import { underProfile } from './evaluate.js';
import { exact } from './exact.js';
import type { Bare, Bound, ByKind, NumberPart, Shape } from './model.js';
import { judgeOf } from './string-formats.js';
import type { NumberFormat, StringFormat } from './types/format.js';

const ajv = new Ajv2020({ strict: false, logger: false });
addFormats.default(ajv);

function accepts(shape: Shape, value: JsonValue): boolean {
  return underProfile(model(shape), value).accepted;
}

function ofText(format: StringFormat): Shape {
  return { kind: 'by-kind', kinds: { string: { format } } };
}

function ofNumber(part: NumberPart): Shape {
  return { kind: 'by-kind', kinds: { number: part } };
}

/** A text each pair of meanings with one name decides differently, and who takes it. */
const TWO_MEANINGS: readonly (readonly [StringFormat, StringFormat, string, boolean])[] = [
  [{ name: 'time', whose: 'shared' }, { name: 'time', whose: 'zod' }, '12:00:00', false],
  [{ name: 'time', whose: 'shared' }, { name: 'time', whose: 'zod' }, '12:00:00Z', true],
  [
    { name: 'date-time', whose: 'shared' },
    { name: 'date-time', whose: 'zod', offset: true, local: false },
    '2016-12-31T23:59:60Z',
    true,
  ],
  [{ name: 'duration', whose: 'shared' }, { name: 'duration', whose: 'zod' }, 'PT1.5S', false],
  [{ name: 'email', whose: 'shared' }, { name: 'email', whose: 'zod' }, 'a!b@c.org', true],
  [
    { name: 'uuid', whose: 'shared' },
    { name: 'uuid', whose: 'zod' },
    '00000000-0000-0000-0000-000000000001',
    true,
  ],
  [
    { name: 'uuid', whose: 'zod' },
    { name: 'uuid', whose: 'zod', version: 7 },
    'f81d4fae-7dec-41d0-8765-00a0c91e6bf6',
    true,
  ],
  [
    { name: 'time', whose: 'zod' },
    { name: 'time', whose: 'zod', precision: 'minute' },
    '12:00:00',
    true,
  ],
  [
    { name: 'time', whose: 'zod', precision: 3n },
    { name: 'time', whose: 'zod', precision: 0n },
    '12:00:00.123',
    true,
  ],
];

describe('two meanings of one name', () => {
  it.each(TWO_MEANINGS)('%o and %o: %s', (one, other, text, byOne) => {
    expect(accepts(ofText(one), text)).toBe(byOne);
    expect(accepts(ofText(other), text)).toBe(!byOne);
    expect(canonical(ofText(one))).not.toEqual(canonical(ofText(other)));
  });
});

describe('a number format', () => {
  const NAMES: readonly NumberFormat['name'][] = ['int32', 'int64', 'double'];
  const GIVEN = [0, 1.5, -1, 2147483647, 2147483648, -2147483648, -2147483649, 2 ** 53, 1e300];

  it.each(NAMES)('%s takes what Ajv says it does', (name) => {
    const validate = ajv.compile({ type: 'number', format: name });
    const shape = ofNumber({ format: { name } });
    // Ajv gives `int64` no range: 1e300 is a whole number, and that is all it asks.
    const asked = name === 'int64' ? GIVEN.filter((value) => value !== 1e300) : GIVEN;

    expect(asked.filter((value) => accepts(shape, value) !== validate(value))).toEqual([]);
  });

  it('has the range its specification gives: no int64 is 1e300', () => {
    expect(accepts(ofNumber({ format: { name: 'int64' } }), 1e300)).toBe(false);
    expect(accepts(ofNumber({ format: { name: 'int64' } }), 2 ** 63)).toBe(false);
    expect(accepts(ofNumber({ format: { name: 'int64' } }), -(2 ** 62))).toBe(true);
  });

  it('is one value with what it says already, and keeps what it does not', () => {
    const format = { name: 'int32' } as const;
    const bound = (coefficient: bigint): Bound => ({
      value: exact(coefficient),
      exclusive: false,
    });

    expect(canonical(ofNumber({ whole: true, most: bound(2147483647n), format }))).toEqual(
      ofNumber({ format }),
    );
    const narrower = ofNumber({ most: bound(10n), format });
    expect(canonical(narrower)).toEqual(narrower);
    const fractions = ofNumber({ whole: true, format: { name: 'double' } });
    expect(canonical(fractions)).toEqual(fractions);
  });

  it('whose values no specification lists is not answered for', () => {
    expect(() => accepts(ofNumber({ format: { name: 'float' } }), 0.1)).toThrow(
      'no specification says which numbers the format float takes',
    );
    expect(() => judgeOf({ name: 'idn-email', whose: 'shared' })('a')).toThrow(
      'no judge here says',
    );
  });
});

describe('a format applies to its own kind of value', () => {
  const kinds: ByKind = { ...ANY, string: { format: { name: 'date', whose: 'shared' } } };
  const shape: Shape = { kind: 'by-kind', kinds: { string: 'any', ...kinds } };
  const validate = ajv.compile({ format: 'date' });

  it.each([5, null, true, '2024-02-29', '2023-02-29', ['x']])('%j, as Ajv says', (value) => {
    expect(accepts(shape, value)).toBe(validate(value));
  });
});

describe('a name that decides nothing', () => {
  const numbers: Bare = { kind: 'by-kind', kinds: { number: 'any' } };

  // `type: number` with `format: uri`, a name nobody defines, and a hint.
  it.each<[string, Bare, readonly JsonValue[]]>([
    ['uri', numbers, [5]],
    ['x-money', EVERY, [5, 'zz', null, { a: 1 }]],
    ['password', EVERY, [5, 'zz', null, { a: 1 }]],
  ])('%s is said, and refuses nothing', (format, of, values) => {
    const shape: Shape = { kind: 'said', said: { format }, of };

    expect(canonical(shape)).toEqual(shape);
    expect(values.filter((value) => !accepts(shape, value))).toEqual([]);
  });
});

describe('what Zod and JSON Schema name alike and mean alike', () => {
  it('is one value: no text of these is decided in two ways', () => {
    const texts = {
      date: ['2024-02-29', '2023-02-29', '1900-02-29', '2000-02-29', '2024-1-1', '0000-01-01'],
      ipv4: ['192.0.2.1', '192.0.02.1', '192.0.2.256', '192.0.2'],
      ipv6: ['::1', '2001:db8::', '2001:db8::192.0.2.1', '2001:db8::1::1', '2001:db8::1%eth0'],
      hostname: ['a.b', 'a.b.', '-a.b', 'a_b', 'a', '', '1.2'],
      byte: ['', 'YQ==', 'YQ', 'YWI=', 'YWJj', 'Y-_j', 'YQ==YQ=='],
    };
    const schemas = {
      date: z.iso.date(),
      ipv4: z.ipv4(),
      ipv6: z.ipv6(),
      hostname: z.hostname(),
      byte: z.base64(),
    };
    const differ = Object.entries(schemas).flatMap(([format, schema]) => {
      const validate = ajv.compile({ type: 'string', format });
      return (new Map(Object.entries(texts)).get(format) ?? [])
        .filter((text) => validate(text) !== schema.safeParse(text).success)
        .map((text) => `${format} ${JSON.stringify(text)}`);
    });

    expect(differ).toEqual([]);
  });
});
