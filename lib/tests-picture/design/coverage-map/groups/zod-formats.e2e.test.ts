/** Zod's formats are read from its own types through the compiler: an end-to-end test. */

import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { readZodConstructs } from '../../../rows/zod-constructs.js';
import { model } from '../../build.js';
import { canonical } from '../../canonical.js';
import { underProfile } from '../../evaluate.js';
import type { ByKind, Shape } from '../../model.js';

import { ZOD_FORMATS, type ZodFormat } from './zod-formats.js';

const { stringFormats, numberFormats, bigintFormats } = readZodConstructs();

function digest(algorithm: string, encoding: 'hex' | 'base64' | 'base64url'): string {
  return createHash(algorithm).update('a').digest(encoding);
}

function hashes(algorithm: 'md5' | 'sha1' | 'sha256' | 'sha384' | 'sha512') {
  const encodings = ['hex', 'base64', 'base64url'] as const;
  return Object.fromEntries(
    encodings.map((enc) => [
      `${algorithm}_${enc}`,
      [z.hash(algorithm, { enc }), digest(algorithm, enc), 'a-hash'],
    ]),
  );
}

function token(): string {
  const part = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
  // Zod reads the head and the body, and checks no signature.
  return `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: 'a' })}.YQ`;
}

/** The schema Zod builds for each, then values: the first it takes, the second it refuses. */
const OF_ZOD: Readonly<Record<string, readonly [z.ZodType, ...(string | number)[]]>> = {
  base64: [z.base64(), 'YQ==', 'YQ', ''],
  base64url: [z.base64url(), 'YQ', 'YQ==', '-_-_'],
  cidrv4: [z.cidrv4(), '192.0.2.0/24', '192.0.2.0/33', '192.0.2.0'],
  cidrv6: [z.cidrv6(), '2001:db8::/32', '2001:db8::/129', '2001:db8::'],
  credit_card: [z.creditCard(), '4111111111111111', '4111111111111112'],
  cuid: [z.cuid(), 'cjld2cjxh0000qzrmn831i7rn', 'x'],
  cuid2: [z.cuid2(), 'tz4a98xxat96iws9zmbrgj3a', 'A-'],
  currency_code: [z.currencyCode(), 'GBP', 'ZZZ'],
  date: [z.iso.date(), '2024-02-29', '2023-02-29'],
  datetime: [z.iso.datetime(), '2024-01-01T00:00:00Z', '2024-01-01T00:00:00+01:00'],
  duration: [z.iso.duration(), 'PT1.5S', 'P', 'P1Y1D'],
  e164: [z.e164(), '+441632960000', '01632960000'],
  email: [z.email(), 'a@b.co', 'a!b@c.org'],
  emoji: [z.emoji(), '😀', 'a'],
  ends_with: [z.string().endsWith('.b'), 'a.b', 'a.bc', 'ab', '.b\n'],
  guid: [z.guid(), '00000000-0000-0000-0000-000000000001', 'a'],
  hex: [z.hex(), 'fF', 'g'],
  hostname: [z.hostname(), 'a.b', '-a.b'],
  iban: [z.iban(), 'GB82WEST12345698765432', 'GB83WEST12345698765432'],
  includes: [z.string().includes('.b', { position: 1 }), 'a.b', '.b', 'ab', '\n.b'],
  ipv4: [z.ipv4(), '192.0.2.1', '192.0.2.256'],
  ipv6: [z.ipv6(), '2001:db8::1', '2001:db8::1::1'],
  jwt: [z.jwt(), token(), 'a.b.c'],
  ksuid: [z.ksuid(), '0ujtsYcgvSTl8PAuAdqWYSMnLOv', 'a'],
  lowercase: [z.string().lowercase(), 'aé1', 'aB', 'É', ''],
  mac: [z.mac(), '00:00:5e:00:53:01', '00-00-5e-00-53-01', '00:00:5E:00:53:af'],
  nanoid: [z.nanoid(), 'V1StGXR8_Z5jdHi6B-myT', 'V1StGXR8_Z5jdHi6B-my'],
  regex: [z.string().regex(/^[ab]+$/), 'ab', 'abc'],
  starts_with: [z.string().startsWith('a.'), 'a.b', 'ab', '\na.'],
  time: [z.iso.time(), '12:00', '12:00:00Z', '12:00:00.5'],
  ulid: [z.ulid(), '01ARZ3NDEKTSV4RRFFQ69G5FAV', 'a'],
  uppercase: [z.string().uppercase(), 'AÉ1', 'aB', 'é', ''],
  url: [z.url(), 'http://example.org/ a', 'example.org'],
  uuid: [z.uuid(), 'f81d4fae-7dec-41d0-8765-00a0c91e6bf6', '00000000-0000-0000-0000-000000000001'],
  xid: [z.xid(), '9m4e2mr0ui3e8a215n4g', 'a'],
  ...hashes('md5'),
  ...hashes('sha1'),
  ...hashes('sha256'),
  ...hashes('sha384'),
  ...hashes('sha512'),
  float32: [z.float32(), 0.1, 3.5e38, -3.5e38, 3.4028234663852886e38],
  float64: [z.float64(), Number.MAX_VALUE, '1', 0.1],
  int32: [z.int32(), 2147483647, 2147483648, 1.5],
  safeint: [z.int(), 9007199254740991, 9007199254740992, 1.5],
  uint32: [z.uint32(), 4294967295, -1, 1.5],
};

function shapeOf(format: Exclude<ZodFormat, { readonly refused: string }>): Shape {
  const kinds: ByKind & object =
    'text' in format ? { string: format.text } : { number: format.number };
  return canonical({ kind: 'by-kind', kinds: { ...kinds, null: 'any' } });
}

describe('P9a: Zod’s formats', () => {
  it('are 57, and each is placed', () => {
    const names = [
      ...stringFormats.map(({ format }) => format),
      ...numberFormats,
      ...bigintFormats,
    ];

    expect(names).toHaveLength(57);
    expect(Object.keys(ZOD_FORMATS).sort()).toEqual([...names].sort());
  });

  it('are outside the model only where they are of `bigint`, by a clause', () => {
    const refused = Object.entries(ZOD_FORMATS).filter(([, one]) => 'refused' in one);

    expect(refused.map(([name]) => name)).toEqual([...bigintFormats]);
  });

  it('are each judged: every one that is held has a schema here', () => {
    const held = Object.entries(ZOD_FORMATS).filter(([, one]) => !('refused' in one));

    expect(Object.keys(OF_ZOD).sort()).toEqual(held.map(([name]) => name).sort());
  });

  it.each(Object.entries(OF_ZOD))('%s takes what Zod takes', (name, [schema, ...values]) => {
    const format = ZOD_FORMATS[name];
    if (format === undefined || 'refused' in format) {
      throw new Error(`${name} is not held`);
    }
    const byZod = values.map((value) => schema.safeParse(value).success);
    const held = model(shapeOf(format));

    expect(byZod.slice(0, 2)).toEqual([true, false]);
    expect(values.map((value) => underProfile(held, value).accepted)).toEqual(byZod);
  });

  it('are each a value of their own', () => {
    const shapes = Object.values(ZOD_FORMATS).flatMap((one) =>
      'refused' in one ? [] : [shapeOf(one)],
    );
    const same = shapes.filter((shape, index) =>
      shapes.slice(0, index).some((other) => isDeepStrictEqual(other, shape)),
    );

    expect(same).toEqual([]);
  });
});
