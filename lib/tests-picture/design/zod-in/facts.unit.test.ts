/**
 * What a reader of Zod may rely on, pinned.
 *
 * Each fact is run on the oldest version of Zod a reader accepts and on the installed
 * one, so a release that changes one fails here. The facts are about Zod, and none is
 * about this repository. How a module is loaded is no fact about Zod, and is not here.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, it, expect } from 'vitest';
import * as latest from 'zod';
import * as mini from 'zod/mini';

import { CONSTRUCTS, saidBy } from './constructs.js';
import {
  held,
  INSTALLED,
  isPart,
  OLDEST,
  VERSIONS,
  type Part,
  type Schema,
  type Zod,
} from './versions.js';

const def = (part: unknown, ...path: readonly (string | number)[]): unknown =>
  held(part, '_zod', 'def', ...path);
const parent = (part: unknown): unknown => held(part, '_zod', 'parent');
const has = (part: Part, trait: string): boolean => part._zod.traits.has(trait);
const accepts = (schema: Schema, value: unknown): boolean => schema.safeParse(value).success;

describe('the versions', () => {
  it.each(VERSIONS)('%s is the version each schema says it is', (version, z) => {
    const { major, minor, patch } = Object.assign(
      { major: 0, minor: 0, patch: 0 },
      held(z.string(), '_zod', 'version'),
    );

    expect([major, minor, patch].join('.')).toBe(version);
  });
});

describe.each(VERSIONS)('Zod %s', (version, z: Zod) => {
  const isOldest = version === '4.5.0';

  describe('1. the definition holds each kind with its arguments', () => {
    it.each(CONSTRUCTS)('%s', (_name, make, holds) => {
      expect(saidBy(make(z))).toEqual(holds);
    });
  });

  describe('2. the bag is not to be read', () => {
    it('holds bounds in the oldest version and nothing in the installed one', () => {
      expect(z.number().gt(1)._zod.bag).toEqual(isOldest ? { exclusiveMinimum: 1 } : {});
      expect(z.string().min(1)._zod.bag).toEqual(isOldest ? { minimum: 1 } : {});
    });
  });

  describe('3. a kind is told from its neighbour by its traits', () => {
    it('tells an exact optional from an optional, which share a type', () => {
      expect(has(z.string().optional(), '$ZodOptional')).toBe(true);
      expect(has(z.string().optional(), '$ZodExactOptional')).toBe(false);
      expect(has(z.string().exactOptional(), '$ZodExactOptional')).toBe(true);
    });

    it('tells an exclusive union from a discriminated one, which both say inclusive: false', () => {
      const exclusive = z.xor([z.string(), z.number()]);
      const discriminated = z.discriminatedUnion('k', [z.object({ k: z.literal(['a']) })]);

      expect([def(exclusive, 'inclusive'), def(discriminated, 'inclusive')]).toEqual([
        false,
        false,
      ]);
      expect([has(exclusive, '$ZodXor'), has(discriminated, '$ZodXor')]).toEqual([true, false]);
      expect(has(discriminated, '$ZodDiscriminatedUnion')).toBe(true);
    });

    it('tells a default that is checked from one that is not', () => {
      const stated = z.string().min(5).default('x');
      const checked = z.string().min(5).prefault('x');

      expect([has(stated, '$ZodDefault'), has(checked, '$ZodDefault')]).toEqual([true, false]);
      expect([accepts(stated, undefined), accepts(checked, undefined)]).toEqual([true, false]);
    });

    it('tells an instance-of schema from a custom one in the installed version only', () => {
      expect(has(z.instanceof(Date), 'ZodInstanceOf')).toBe(!isOldest);
    });
  });

  describe('4. a key may be absent when optin is stated', () => {
    const ROWS: readonly (readonly [string, Schema, string | undefined])[] = [
      ['a plain schema', z.string(), undefined],
      ['optional', z.string().optional(), 'optional'],
      ['exactOptional', z.string().exactOptional(), 'optional'],
      ['default', z.string().default('x'), 'defaulted'],
      ['prefault', z.string().prefault('x'), 'defaulted'],
      ['catch', z.string().catch('x'), 'optional'],
      ['nonoptional', z.nonoptional(z.string().optional()), undefined],
      ['optional under nullable', z.nullable(z.string().optional()), 'optional'],
      ['default under nullable', z.nullable(z.string().default('x')), 'defaulted'],
      ['default under readonly', z.readonly(z.string().default('x')), 'defaulted'],
      ['default under optional', z.optional(z.string().default('x')), 'defaulted'],
      ['a union that takes undefined', z.union([z.string(), z.undefined()]), undefined],
      ['a union with an optional side', z.union([z.string(), z.number().optional()]), 'optional'],
      ['a lazy optional', z.lazy(() => z.string().optional()), 'optional'],
      ['unknown', z.unknown(), undefined],
      ['undefined', z.undefined(), undefined],
    ];

    it.each(ROWS)('%s', (_name, schema, optin) => {
      expect(held(schema, '_zod', 'optin')).toBe(optin);
      expect(accepts(z.object({ a: schema }), {})).toBe(optin !== undefined);
    });
  });

  describe('5. a reference is the same instance', () => {
    const named = z.string();
    const object = z.object({ a: named });

    it('is kept by optional, array, extend, partial and a getter', () => {
      const holder = z.object({
        get a() {
          return named;
        },
      });

      expect(def(named.optional(), 'innerType')).toBe(named);
      expect(def(named.array(), 'element')).toBe(named);
      expect(def(object.extend({ b: z.null() }), 'shape', 'a')).toBe(named);
      expect(def(def(object.partial(), 'shape', 'a'), 'innerType')).toBe(named);
      expect(def(holder, 'shape', 'a')).toBe(named);
    });

    it('is a use with words of its own after describe: a new instance, the same definition', () => {
      const use = named.describe('words');

      expect(use).not.toBe(named);
      expect(def(use)).toBe(def(named));
      expect(parent(use)).toBe(named);
    });

    it('is a new shape after a check: a new definition', () => {
      expect(def(named.optional())).not.toBe(def(named));
      expect(def(z.string().min(3))).not.toBe(def(named));
    });
  });

  describe('6. recursion', () => {
    it('gives the same instance back through a getter', () => {
      const node = z.object({
        get kids(): Schema {
          return z.array(node);
        },
      });

      expect(def(node, 'shape', 'kids')).toBe(def(node, 'shape', 'kids'));
      expect(def(def(node, 'shape', 'kids'), 'element')).toBe(node);
    });

    it('gives the same instance back through a lazy, if its inner type is read', () => {
      const list: Schema = z.lazy(() => z.array(list));
      const inner = (): unknown => held(list, '_zod', 'innerType');

      expect(inner()).toBe(inner());
      expect(def(inner(), 'element')).toBe(list);
    });

    it('unfolds without end through a lazy that makes a new schema at each call', () => {
      const unfolding = (): Schema => z.lazy(() => z.array(unfolding()));
      const seen = new Set<unknown>();
      let at: unknown = unfolding();
      while (isPart(at) && !seen.has(at) && seen.size < 2000) {
        seen.add(at);
        at = def(held(at, '_zod', 'innerType'), 'element');
      }

      expect(seen.size).toBe(2000);
    });

    it('doubles at each level through two getters that make new schemas', () => {
      const tree = (): Schema =>
        z.object({
          get left() {
            return tree();
          },
          get right() {
            return tree();
          },
        });
      const count = (part: unknown, depth: number): number =>
        depth === 0
          ? 1
          : 1 +
            count(def(part, 'shape', 'left'), depth - 1) +
            count(def(part, 'shape', 'right'), depth - 1);

      expect(count(tree(), 10)).toBe(2 ** 11 - 1);
    });
  });

  describe('7. annotations are in a registry that copies of Zod share', () => {
    it('is the same registry for both versions', () => {
      const both = new Set(VERSIONS.map(([, zod]) => zod.globalRegistry));

      expect(both.size).toBe(1);
    });

    it('accepts two schemas with one id', () => {
      const id = `twice in ${version}`;
      const [one, other] = [z.string().meta({ id }), z.number().meta({ id })];

      expect([z.globalRegistry.get(one), z.globalRegistry.get(other)]).toEqual([{ id }, { id }]);
    });

    it('gives a clone an id of its own, and the definition does not tell it from a use', () => {
      const named = z.string().meta({ id: `named in ${version}`, title: 'a title' });
      const clone = named.meta({ id: `clone in ${version}` });

      expect(def(clone)).toBe(def(named));
      expect(parent(clone)).toBe(named);
      expect(z.globalRegistry.get(clone)).toEqual({
        id: `clone in ${version}`,
        title: 'a title',
      });
    });
  });

  describe('8. a length counts code points', () => {
    it.each([
      ['one character outside the basic plane', '\u{1F600}', 1],
      ['a letter and a combining accent', 'e\u0301', 2],
      ['half of a pair', '\uD83D', 1],
    ])('%s', (_name, value, length) => {
      expect(accepts(z.string().length(length), value)).toBe(true);
      expect(accepts(z.string().max(length - 1), value)).toBe(false);
    });
  });

  describe('9. a pattern does not always say all a format tests', () => {
    const patternTakes = (schema: Schema, value: string): boolean | undefined => {
      const pattern = def(schema, 'pattern');
      return pattern instanceof RegExp ? pattern.test(value) : undefined;
    };

    it('takes what base64 refuses, in the installed version only', () => {
      const taken = [accepts(z.base64(), 'YWJ'), patternTakes(z.base64(), 'YWJ')];

      expect(taken).toEqual([false, !isOldest]);
    });

    it.each([
      ['base64url', z.base64url(), 'a'],
      ['creditCard', z.creditCard(), '4111111111111112'],
    ])('takes what %s refuses', (_name, schema, value) => {
      expect([accepts(schema, value), patternTakes(schema, value)]).toEqual([false, true]);
    });

    it.each([
      ['ipv6', z.ipv6(), '2001:db8::192.0.2.1'],
      ['cidrv6', z.cidrv6(), '2001:db8::192.0.2.1/96'],
    ])('refuses what %s takes, for Zod does not test it', (_name, schema, value) => {
      expect([accepts(schema, value), patternTakes(schema, value)]).toEqual([true, false]);
    });

    it('is absent for url and jwt', () => {
      expect([def(z.url(), 'pattern'), def(z.jwt(), 'pattern')]).toEqual([undefined, undefined]);
    });
  });

  describe('10. a pattern cannot move as its text', () => {
    const asJsonSchema = (pattern: RegExp): RegExp => new RegExp(pattern.source, 'u');

    it('loses its flags', () => {
      expect(accepts(z.string().regex(/^a$/i), 'A')).toBe(true);
      expect(asJsonSchema(/^a$/i).test('A')).toBe(false);
    });

    it('counts a character outside the basic plane as two', () => {
      expect(accepts(z.string().regex(/^.$/), '\u{1F600}')).toBe(false);
      expect(asJsonSchema(/^.$/).test('\u{1F600}')).toBe(true);
    });

    it.each([[String.raw`^a\-b$`], [String.raw`[\w-.]`]])(
      'is refused under u, and taken without it: %s',
      (source) => {
        expect(() => z.string().regex(new RegExp(source))).not.toThrow();
        expect(() => new RegExp(source, 'u')).toThrow(SyntaxError);
      },
    );
  });

  describe('11. a record has a finite key set in more forms than an enum', () => {
    const keys = z.enum({ a: 'a', b: 'b' });
    const union = z.union([z.literal(['a']), z.literal(['b'])]);

    it('holds the set of an enum, a union of literals and a readonly enum, and not of a lazy', () => {
      const both = new Set(['a', 'b']);

      expect(
        [keys, union, keys.readonly(), z.lazy(() => keys)].map((key) =>
          held(key, '_zod', 'values'),
        ),
      ).toEqual([both, both, both, undefined]);
    });

    it.each([
      ['an enum', keys],
      ['a union of literals', union],
      ['a readonly enum', keys.readonly()],
    ])('requires each key of %s', (_name, key) => {
      expect(accepts(z.record(key, z.number()), { a: 1 })).toBe(false);
      expect(accepts(z.record(key, z.number()), { a: 1, b: 2 })).toBe(true);
      expect(accepts(z.record(key, z.number()), { a: 1, b: 2, c: 3 })).toBe(false);
    });

    it('requires no key of a lazy enum, and refuses any other', () => {
      const record = z.record(
        z.lazy(() => keys),
        z.number(),
      );

      expect([{}, { a: 1 }, { a: 1, c: 3 }].map((value) => accepts(record, value))).toEqual([
        true,
        true,
        false,
      ]);
    });

    it('lets a key be absent if its value may be, or the record is partial', () => {
      expect(accepts(z.record(keys, z.number().optional()), {})).toBe(true);
      expect(accepts(z.record(keys, z.number().default(1)), {})).toBe(true);
      expect(accepts(z.partialRecord(keys, z.number()), {})).toBe(true);
    });
  });

  describe('13. a format of JSON Schema is not always the one Zod tests', () => {
    const ajv = new Ajv2020();
    addFormats.default(ajv);
    const ROWS: readonly (readonly [string, Schema, string, boolean, boolean])[] = [
      ['time', z.iso.time(), '12:00:00', true, false],
      ['time', z.iso.time(), '12:00:00Z', false, true],
      ['date-time', z.iso.datetime(), '2026-01-01T00:00:00+01:00', false, true],
      ['duration', z.iso.duration(), 'PT1.5S', true, false],
      ['uuid', z.uuid(), '123e4567-e89b-02d3-a456-426614174000', false, true],
      ['date', z.iso.date(), '2026-02-30', false, false],
    ];

    it.each(ROWS)('%s %#', (format, schema, value, zodTakes, formatTakes) => {
      expect(accepts(schema, value)).toBe(zodTakes);
      expect(ajv.validate({ type: 'string', format }, value)).toBe(formatTakes);
    });
  });

  describe('what a runtime read cannot see', () => {
    it.each(['default', 'prefault'] as const)(
      'cannot tell a %s given as a value from one given as a function',
      (method) => {
        let calls = 0;
        const given = z.string()[method]('x');
        const made = z.string()[method](() => {
          calls += 1;
          return 'x';
        });

        expect(Reflect.ownKeys(made._zod.def)).toEqual(Reflect.ownKeys(given._zod.def));
        expect([...made._zod.traits]).toEqual([...given._zod.traits]);
        calls = 0;
        expect(def(made, 'defaultValue')).toBe('x');
        expect(calls).toBe(1);
      },
    );

    it('cannot tell a format with a function of its author from one with a pattern', () => {
      const options = { abort: false, pattern: /^m/ };
      const tested = z.stringFormat('mine', (value) => value === 'q', options);
      const matched = z.stringFormat('mine', /^m/, { abort: false });

      expect(saidBy(tested)).toEqual(saidBy(matched));
      expect([accepts(tested, 'm'), accepts(matched, 'm')]).toEqual([false, true]);
    });

    it('sees nothing of a brand', () => {
      const schema = z.string();

      expect(schema.brand('Brand')).toBe(schema);
    });

    it('cannot tell a message from a message function', () => {
      expect(typeof def(z.string('no'), 'error')).toBe('function');
      expect(typeof def(z.string({ error: () => 'no' }), 'error')).toBe('function');
    });

    it('cannot tell a compiled schema from a use of the schema it was made from', () => {
      const schema = z.string();
      const compiled = z.compile(schema);

      expect(def(compiled)).toBe(def(schema));
      expect(parent(compiled)).toBe(schema);
    });
  });
});

describe('the two versions together', () => {
  it('differ in the patterns of three formats alone', () => {
    const differing = CONSTRUCTS.filter(
      ([, make]) =>
        String(def(make(OLDEST), 'pattern')) !== String(def(make(INSTALLED), 'pattern')),
    );

    expect(differing.map(([name]) => name)).toEqual(['email', 'base64', 'emoji']);
  });
});

describe('in the installed version alone', () => {
  it('sees nothing of a parser put in place of the schema’s own', () => {
    const schema = latest.string();
    const replaced = latest.withParser(schema, () => 'anything');

    expect(replaced._zod.def).toBe(schema._zod.def);
    expect([...replaced._zod.traits]).toEqual([...schema._zod.traits]);
    expect([schema.safeParse(5).success, replaced.safeParse(5).success]).toEqual([false, true]);
  });

  it('cannot tell a check’s own `when` from the one Zod sets', () => {
    const options = { abort: false, when: () => false };
    const own = latest.string().check(latest.minLength(3, options));
    const zods = latest.string().min(3);

    expect([own, zods].map((schema) => typeof def(def(schema, 'checks', 0), 'when'))).toEqual([
      'function',
      'function',
    ]);
    expect([own, zods].map((schema) => schema.safeParse('a').success)).toEqual([true, false]);
  });
});

describe('12. zod/mini holds the same definitions', () => {
  it('has the traits of the core, and class names of its own', () => {
    expect(mini.string()._zod.def).toEqual(latest.string()._zod.def);
    expect(mini.string()._zod.traits).toEqual(
      new Set(['$ZodString', '$ZodType', 'ZodMiniString', 'ZodMiniType']),
    );
  });

  it('sets a default by a function', () => {
    const schema = mini._default(mini.string(), 'x');

    expect(schema._zod.traits.has('$ZodDefault')).toBe(true);
    expect(schema._zod.def.defaultValue).toBe('x');
  });
});
