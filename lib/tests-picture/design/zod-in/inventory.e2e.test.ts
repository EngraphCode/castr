/**
 * The inventory of Zod's constructs, recomputed from Zod.
 *
 * The lists come from three places, because none is whole: Zod's types, what its modules
 * export, and the parts its functions build. This test compiles against both installed
 * versions of Zod, so it is an end-to-end test.
 */

import { describe, it, expect } from 'vitest';
import * as latest from 'zod';
import * as latestMini from 'zod/mini';
import * as oldest from 'zod-4-5';
import * as oldestMini from 'zod-4-5/mini';

import { readZodBuilders } from '../../rows/zod-builders.js';
import { readZodConstructs } from '../../rows/zod-constructs.js';
import { compileZodProbe, literalValues, propertyType } from '../../rows/zod-types.js';

import { CONSTRUCTS } from './constructs.js';
import {
  CHECKS,
  EXPORTS,
  FAMILIES,
  KINDS,
  NUMBER_FORMATS,
  STRING_FORMATS,
  TRAITS,
  type Decision,
  type Inventory,
} from './inventory.js';
import { held, isPart, VERSIONS } from './versions.js';

const typed = readZodConstructs();
const builders = readZodBuilders();

/** The modules of both versions, whose exports are read by name. */
const MODULES: readonly object[] = [latest.z, latestMini.z, oldest.z, oldestMini.z];
const CORES: readonly object[] = [latest.core, oldest.core];
const NAMESPACES = ['iso', 'coerce'];

function isClass(value: unknown): value is { readonly name: string } {
  return typeof value === 'function' && Object.hasOwn(value, 'init');
}

const namesOf = (inventory: Inventory): ReadonlySet<string> => new Set(Object.keys(inventory));
const exportsOf = (module: object): readonly (readonly [string, unknown])[] => [
  ...Object.entries(module),
  ...NAMESPACES.flatMap((namespace) =>
    Object.entries(Object(held(module, namespace))).map(
      ([name, value]: [string, unknown]) => [`${namespace}.${name}`, value] as const,
    ),
  ),
];

/** Every part an example builds, with the parts inside it, getters read and lazies left. */
function partsIn(value: unknown): readonly object[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const inside = isPart(value) ? value._zod.def : value;
  const within = Object.values(inside).flatMap(partsIn);
  return held(value, '_zod') === undefined ? within : [value, ...within];
}

const PARTS = VERSIONS.flatMap(([, z]) => CONSTRUCTS.flatMap(([, make]) => partsIn(make(z))));

/** What the definitions of the examples state in one field. */
function stated(field: string, check?: readonly string[]): ReadonlySet<unknown> {
  return new Set(
    PARTS.map((part) => held(part, '_zod', 'def'))
      .filter((def) => check === undefined || check.includes(String(held(def, 'check'))))
      .map((def) => held(def, field))
      .filter((value) => value !== undefined),
  );
}

const without = (names: Iterable<unknown>, ...left: readonly string[]): ReadonlySet<unknown> =>
  new Set([...names].filter((name) => !left.some((other) => other === name)));

describe('the kinds of schema', () => {
  it('are the 40 Zod’s types state', () => {
    expect(namesOf(KINDS)).toEqual(new Set(typed.kindValues));
    expect(namesOf(KINDS).size).toBe(40);
  });

  it('each have an example, save int, which nothing makes', () => {
    expect(stated('type')).toEqual(without(namesOf(KINDS), 'int'));
  });
});

describe('the checks', () => {
  it('are those of Zod’s types, with those only its functions show', () => {
    const inTypes = new Set([...typed.checks.map(({ check }) => check), 'custom']);

    expect(without(namesOf(CHECKS), ...inTypes)).toEqual(new Set(['describe', 'meta']));
    expect(without(inTypes, ...namesOf(CHECKS))).toEqual(new Set());
  });

  it('each have an example, save properties, which the oldest version has not', () => {
    expect(stated('check')).toEqual(without(namesOf(CHECKS), 'properties'));
    expect(latest.properties({})._zod.def.check).toBe('properties');
  });
});

describe('the formats', () => {
  const defined = typed.stringFormats.map(({ format }) => format);

  it('are the 32 names Zod lists, with the 19 it defines and does not list', () => {
    expect(typed.stringFormatNames).toHaveLength(32);
    expect(typed.stringFormatNames).not.toContain('mac');
    expect(namesOf(STRING_FORMATS)).toEqual(new Set([...typed.stringFormatNames, ...defined]));
    expect(namesOf(STRING_FORMATS).size).toBe(51);
  });

  it('each have an example, save one nothing makes and two the oldest version has not', () => {
    const examples = without(stated('format', ['string_format']), 'mine');

    expect(examples).toEqual(
      without(namesOf(STRING_FORMATS), 'json_string', 'iban', 'currency_code'),
    );
    expect([latest.iban(), latest.currencyCode()].map(({ _zod }) => _zod.def.format)).toEqual([
      'iban',
      'currency_code',
    ]);
  });

  it('of numbers are those Zod’s types state, each with an example', () => {
    expect(namesOf(NUMBER_FORMATS)).toEqual(
      new Set([...typed.numberFormats, ...typed.bigintFormats]),
    );
    expect(stated('format', ['number_format', 'bigint_format'])).toEqual(namesOf(NUMBER_FORMATS));
  });
});

describe('the oldest version', () => {
  const probe = compileZodProbe(
    'zod-oldest.probe.ts',
    'zod-4-5/v4/core',
    `import type * as core from 'zod-4-5/v4/core';
export type Definition = core.$ZodTypeDef;
export type StringFormats = core.$ZodStringFormats;
`,
  );
  const definition = probe.file.getTypeAliasOrThrow('Definition');
  const formats = probe.file.getTypeAliasOrThrow('StringFormats');

  it('states no kind and no string format the inventory has not', () => {
    expect(literalValues(propertyType(definition.getType(), 'type', definition))).toEqual(
      typed.kindValues,
    );
    expect(without(literalValues(formats.getType()), ...namesOf(STRING_FORMATS))).toEqual(
      new Set(),
    );
  });
});

describe('the exports', () => {
  it('are all that both modules of both versions give, save the classes', () => {
    const found = MODULES.flatMap(exportsOf).filter(([, value]) => !isClass(value));

    expect(namesOf(EXPORTS)).toEqual(new Set(found.map(([name]) => name)));
  });

  it('are 258 in the main module, the classes among them', () => {
    const classes = Object.values(latest.z).filter(isClass);

    expect([Object.keys(latest.z).length, classes.length]).toEqual([258, 79]);
  });

  const made = (is: Decision['is']): readonly string[] =>
    builders.factories
      .filter(({ schemaKinds, checkKinds }) =>
        [
          ...schemaKinds.map((kind) => KINDS[kind]),
          ...checkKinds.map((check) => CHECKS[check]),
        ].some((decision) => decision?.is === is),
      )
      .map(({ name }) => name.replace('z.', ''));

  it.each(made('refused'))('%s is refused, for what it makes is', (name) => {
    expect(EXPORTS[name]?.is).toBe('refused');
  });

  it.each(made('waiting'))('%s waits, for what it makes does', (name) => {
    expect(EXPORTS[name]?.is).toBe('waiting');
  });
});

describe('the traits', () => {
  const classes = [...CORES, ...MODULES, ...MODULES.map((module) => held(module, 'iso'))]
    .flatMap((module) => Object.values(Object(module)))
    .filter(isClass)
    .map(({ name }) => name);

  it('are the name of every class of both versions and both modules', () => {
    expect(namesOf(TRAITS)).toEqual(new Set(classes));
    expect(namesOf(TRAITS).size).toBe(252);
  });

  it('take in every trait an example carries', () => {
    const carried = PARTS.flatMap((part) => [...Object(held(part, '_zod', 'traits') ?? [])]);

    expect(without(carried, ...namesOf(TRAITS))).toEqual(new Set());
  });
});

describe('the count of each family', () => {
  const count = (inventory: Inventory): Readonly<Record<Decision['is'], number>> => {
    const of = (is: Decision['is']): number =>
      Object.values(inventory).filter((decision) => decision.is === is).length;
    return {
      read: of('read'),
      refused: of('refused'),
      waiting: of('waiting'),
      'no schema': of('no schema'),
    };
  };

  it('is as it was when last read', () => {
    const counts = Object.fromEntries(FAMILIES.map(([name, family]) => [name, count(family)]));
    console.table(counts);

    expect(counts).toEqual({
      'kinds of schema': { read: 21, refused: 17, waiting: 2, 'no schema': 0 },
      checks: { read: 10, refused: 7, waiting: 2, 'no schema': 0 },
      'string formats': { read: 34, refused: 1, waiting: 16, 'no schema': 0 },
      'number and bigint formats': { read: 5, refused: 2, waiting: 0, 'no schema': 0 },
      'exports that are no class': { read: 90, refused: 44, waiting: 26, 'no schema': 39 },
      traits: { read: 131, refused: 63, waiting: 56, 'no schema': 2 },
      'unseen at runtime': { read: 0, refused: 5, waiting: 2, 'no schema': 0 },
    });
  });
});
