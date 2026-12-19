/**
 * Which texts a string format takes, by an outside judge: Zod for the meanings that are
 * Zod's, and Ajv's checkers for the others. Where there is neither, the question is refused and
 * never answered with yes.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import { fullFormats } from 'ajv-formats/dist/formats.js';
import * as z from 'zod';

import type { Pattern } from './model.js';
import { nothingElse } from './nothing-else.js';
import type { PatternedFormat, StringFormat } from './types/format.js';

type Alone = Extract<StringFormat, { readonly whose: 'shared' }>;
type WithChoices = Extract<Alone, { readonly name: 'url' | 'nanoid' | 'mac' | 'jwt' | 'hash' }>;
type Plain = Exclude<Alone, WithChoices>;
type OfZod = Extract<StringFormat, { readonly whose: 'zod' }>;
type Judge = (text: string) => boolean;

const ajv = new Ajv2020({ formats: fullFormats });

function byAjv(format: string): Judge {
  const validate = ajv.compile({ type: 'string', format });
  return (text) => validate(text);
}

function byZod(schema: z.ZodType): Judge {
  return (text) => schema.safeParse(text).success;
}

function unjudged(name: string): Judge {
  return () => {
    throw new Error(`no judge here says which texts the format ${name} takes`);
  };
}

const PLAIN: Readonly<Record<Plain['name'], Judge>> = {
  base64: byAjv('byte'),
  base64url: unjudged('base64url'),
  char: unjudged('char'),
  'credit-card': byZod(z.creditCard()),
  cuid: byZod(z.cuid()),
  cuid2: byZod(z.cuid2()),
  'currency-code': byZod(z.currencyCode()),
  date: byAjv('date'),
  'date-time': byAjv('date-time'),
  'date-time-local': unjudged('date-time-local'),
  decimal128: unjudged('decimal128'),
  duration: byAjv('duration'),
  e164: byZod(z.e164()),
  email: byAjv('email'),
  emoji: byZod(z.emoji()),
  hex: byZod(z.hex()),
  hostname: byAjv('hostname'),
  'http-date': unjudged('http-date'),
  iban: byZod(z.iban()),
  'idn-email': unjudged('idn-email'),
  'idn-hostname': unjudged('idn-hostname'),
  int64: unjudged('int64'),
  ipv4: byAjv('ipv4'),
  'ipv4-cidr': byZod(z.cidrv4()),
  ipv6: byAjv('ipv6'),
  'ipv6-cidr': byZod(z.cidrv6()),
  iri: unjudged('iri'),
  'iri-reference': unjudged('iri-reference'),
  'json-pointer': byAjv('json-pointer'),
  ksuid: byZod(z.ksuid()),
  language: unjudged('language'),
  'media-range': unjudged('media-range'),
  regex: byAjv('regex'),
  'relative-json-pointer': byAjv('relative-json-pointer'),
  'sf-binary': unjudged('sf-binary'),
  'sf-boolean': unjudged('sf-boolean'),
  'sf-string': unjudged('sf-string'),
  'sf-token': unjudged('sf-token'),
  time: byAjv('time'),
  'time-local': unjudged('time-local'),
  uint64: unjudged('uint64'),
  ulid: byZod(z.ulid()),
  unixtime: unjudged('unixtime'),
  uri: byAjv('uri'),
  'uri-reference': byAjv('uri-reference'),
  'uri-template': byAjv('uri-template'),
  // RFC 4122's own form of an identifier. Ajv also takes its URN, which is a `uri`.
  uuid: byZod(z.guid()),
  xid: byZod(z.xid()),
};

function expression({ source, flags }: Pattern): RegExp {
  return new RegExp(source, flags.join(''));
}

const PATTERNED: Readonly<Record<PatternedFormat, (given: { pattern: RegExp }) => z.ZodType>> = {
  cuid: z.cuid,
  cuid2: z.cuid2,
  duration: z.iso.duration,
  e164: z.e164,
  email: z.email,
  emoji: z.emoji,
  ksuid: z.ksuid,
  ulid: z.ulid,
  xid: z.xid,
};

function digits(precision: 'minute' | bigint | undefined): { precision?: number } {
  if (precision === undefined) {
    return {};
  }
  return { precision: precision === 'minute' ? -1 : Number(precision) };
}

function ofZod(format: OfZod): Judge {
  if ('pattern' in format) {
    const { name, whose: _whose, pattern, ...left } = format;
    nothingElse(left);
    return byZod(PATTERNED[name]({ pattern: expression(pattern) }));
  }
  switch (format.name) {
    case 'email':
    case 'duration':
    case 'base64url': {
      const { name, whose: _whose, ...left } = format;
      nothingElse(left);
      return byZod({ email: z.email, duration: z.iso.duration, base64url: z.base64url }[name]());
    }
    case 'date-time': {
      const { name: _name, whose: _whose, precision, offset, local, ...left } = format;
      nothingElse(left);
      return byZod(z.iso.datetime({ ...digits(precision), offset, local }));
    }
    case 'time': {
      const { name: _name, whose: _whose, precision, ...left } = format;
      nothingElse(left);
      return byZod(z.iso.time(digits(precision)));
    }
    case 'uuid': {
      const { name: _name, whose: _whose, version, ...left } = format;
      nothingElse(left);
      return byZod(z.uuid(version === undefined ? {} : { version: `v${version}` }));
    }
  }
}

function withChoices(format: WithChoices): Judge {
  switch (format.name) {
    case 'url': {
      const { name: _name, whose: _whose, hostname, protocol, ...left } = format;
      nothingElse(left);
      return byZod(
        z.url({
          ...(hostname && { hostname: expression(hostname) }),
          ...(protocol && { protocol: expression(protocol) }),
        }),
      );
    }
    case 'nanoid': {
      const { name: _name, whose: _whose, length, ...left } = format;
      nothingElse(left);
      return byZod(z.nanoid({ length: Number(length) }));
    }
    case 'mac': {
      const { name: _name, whose: _whose, delimiter, ...left } = format;
      nothingElse(left);
      return byZod(z.mac({ delimiter }));
    }
    case 'jwt': {
      const { name: _name, whose: _whose, algorithm, ...left } = format;
      nothingElse(left);
      return byZod(z.jwt(algorithm === undefined ? {} : { alg: algorithm }));
    }
    case 'hash': {
      const { name: _name, whose: _whose, algorithm, encoding, ...left } = format;
      nothingElse(left);
      return byZod(z.hash(algorithm, { enc: encoding }));
    }
  }
}

function isPlain(format: Alone): format is Plain {
  return format.name in PLAIN;
}

/** The judge of one format. */
export function judgeOf(format: StringFormat): Judge {
  if (format.whose === 'shared') {
    if (!isPlain(format)) {
      return withChoices(format);
    }
    const { name, whose: _whose, ...left } = format;
    nothingElse(left);
    return PLAIN[name];
  }
  if (format.whose === 'zod') {
    return ofZod(format);
  }
  const { name, whose, ...left } = format;
  nothingElse(left);
  return unjudged(`${name} of ${whose}`);
}
