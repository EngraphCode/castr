/**
 * Closing an object beside a choice: the three answers, each held to what Ajv decides.
 *
 * - As it stands: the branches already account for every key, so nothing is supplied.
 * - By rewriting: each branch is closed, where that decides as closing the whole would.
 * - Refused: closing the branches would decide some value otherwise, or is not known not to.
 *
 * Ajv judges the raw document, closed by the judge and by no part of Castr: it closes the
 * outer object with `unevaluatedProperties: false`, and leaves the branches open.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  factory,
  isCallExpression,
  isObjectLiteralExpression,
  isPropertyAccessExpression,
  isStringLiteral,
} from 'typescript';
import type { Expression } from 'typescript';
import { describe, expect, it } from 'vitest';

import {
  EVERY,
  NONE,
  STRING,
  all,
  array,
  at,
  closed,
  fields,
  named,
  object,
  pattern,
  ref,
} from '../build.js';
import { constantOf } from '../exact.js';
import type { AtLeastOne, ObjectPart, Shape } from '../model.js';
import type { Root } from '../root.js';

import { closeObjects } from './close.js';
import { broken, compileSchemas, decide, disagreementsIn } from './proof/agree.js';
import type { Change, Compiled } from './proof/agree.js';
import { readOperation } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './read/source.js';
import { writeZodModule } from './write/zod/module.js';

type Schemas = Readonly<Record<string, object>>;

const OPERATION = 'only';

function textOf(schemas: Schemas): string {
  return JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'Closing', version: '1' },
    paths: {
      '/': { get: { operationId: OPERATION, responses: { '200': { description: 'Done' } } } },
    },
    components: { schemas },
  });
}

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function readRoot(schemas: Schemas): Root {
  const source = given(readText(textOf(schemas), 'json'));
  return given(readOperation(source, OPERATION, (node) => readSchema(node, source)));
}

/** A document read, closed and written. Its types are not compared here. */
function compileClosed(schemas: Schemas): Compiled {
  const { root } = given(closeObjects(readRoot(schemas)));
  return {
    text: textOf(schemas),
    operation: OPERATION,
    root,
    schemas: given(writeZodModule(root)),
    types: '',
  };
}

//#region schemas

const TEXT = { type: 'string' };

function open(keys: readonly string[], required: readonly string[] = []): object {
  const properties = Object.fromEntries(keys.map((key) => [key, TEXT]));
  return { type: 'object', properties, required };
}

function shut(keys: readonly string[], required: readonly string[] = []): object {
  return { ...open(keys, required), additionalProperties: false };
}

/** An object that one required constant tells from every other. */
function tagged(tag: string, properties: object, policy: object = {}): object {
  const tags = { tag: { type: 'string', const: tag } };
  return { type: 'object', properties: { ...tags, ...properties }, required: ['tag'], ...policy };
}

const REWRITTEN = {
  'one of two told apart': {
    type: 'object',
    oneOf: [tagged('x', { a: TEXT }), tagged('y', { b: TEXT })],
  },
  'any of two told apart': { anyOf: [tagged('x', { a: TEXT }), tagged('y', { b: TEXT })] },
  'one branch left open': {
    type: 'object',
    oneOf: [tagged('x', { a: TEXT }, { additionalProperties: false }), tagged('y', { b: TEXT })],
  },
  'any, where one has the keys of both': { anyOf: [open(['a'], ['a']), open(['a', 'b'])] },
  'any, where only one is open': { anyOf: [open(['a'], ['a']), shut(['b'], ['b'])] },
  'one, with the same keys': { oneOf: [open(['a', 'b'], ['a']), open(['a', 'b'], ['b'])] },
  'one, where the open one has every key': { oneOf: [open(['a', 'b'], ['b']), shut(['a'])] },
  'objects, lists and text': {
    anyOf: [open(['a']), { type: 'array', items: open(['c'], ['c']) }, TEXT],
  },
  'objects inside branches told apart': {
    type: 'object',
    oneOf: [tagged('x', { in: open(['a'], ['a']) }), tagged('y', { in: open(['b'], ['b']) })],
  },
};

const STANDING = {
  'one of two closed': {
    type: 'object',
    oneOf: [shut(['a', 'b'], ['a']), shut(['a', 'b'], ['b'])],
  },
  'any of two closed': { type: 'object', anyOf: [shut(['a', 'b'], ['a']), shut(['b'], ['b'])] },
};

//#endregion

async function disagreements(compiled: Compiled, schemas?: string): Promise<readonly unknown[]> {
  return disagreementsIn(await decide(compiled, schemas));
}

/** Opens each written object that has this key. */
function openedWhere(key: string): Change {
  const names = (object: Expression | undefined): boolean =>
    object !== undefined &&
    isObjectLiteralExpression(object) &&
    object.properties.some(({ name }) => name && isStringLiteral(name) && name.text === key);
  return (node) =>
    isCallExpression(node) &&
    isPropertyAccessExpression(node.expression) &&
    node.expression.name.text === 'strictObject' &&
    names(node.arguments[0])
      ? factory.createCallExpression(
          factory.createPropertyAccessExpression(node.expression.expression, 'looseObject'),
          undefined,
          node.arguments,
        )
      : undefined;
}

describe('a closed choice, from a document to what Ajv decides', () => {
  it.each(Object.entries(STANDING))('stands as it is: %s', async (name, schema) => {
    const compiled = compileClosed({ [name]: schema });

    expect(given(closeObjects(readRoot({ [name]: schema }))).places).toEqual([]);
    expect(await disagreements(compiled)).toEqual([]);
  });

  it.each(Object.entries(REWRITTEN))('is rewritten: %s', async (name, schema) => {
    const compiled = compileClosed({ [name]: schema });

    expect(given(closeObjects(readRoot({ [name]: schema }))).places).not.toEqual([]);
    expect(await disagreements(compiled)).toEqual([]);
  });

  it('is caught by the samples where a branch left open is taken to stand as it is', async () => {
    const compiled = compileClosed({ only: REWRITTEN['one branch left open'] });

    expect(await disagreements(compiled, broken(compiled.schemas, openedWhere('b')))).not.toEqual(
      [],
    );
  });

  it.each([
    ['one', { oneOf: [open(['a'], ['a']), open(['a', 'b'], ['b'])] }, 'oneOf'],
    ['any', { anyOf: [open(['a']), open(['b'])] }, 'anyOf'],
  ])('is refused where closing each branch decides otherwise: %s', async (_w, schema, word) => {
    const branches = Object.values(schema).flat();
    const naive = compileSchemas({
      only: { [word]: branches.map((branch) => ({ ...branch, additionalProperties: false })) },
    });

    expect(closeObjects(readRoot({ only: schema })).ok).toBe(false);
    expect(await disagreements({ ...naive, text: textOf({ only: schema }) })).not.toEqual([]);
  });

  it('closes a component where it is defined, for a choice and for its use alone', async () => {
    const [left, right] = [tagged('x', { a: TEXT }), tagged('y', { b: TEXT })];
    const left$ = { $ref: '#/components/schemas/left' };
    const compiled = compileClosed({ left, choice: { oneOf: [left$, right] }, list: left$ });
    // The judge does not close a component inside a choice, so it is given the same choice
    // with the component written in place.
    const inPlace = textOf({ left, choice: { oneOf: [left, right] }, list: left$ });

    expect(await disagreements({ ...compiled, text: inPlace })).toEqual([]);
  });
});

describe('every object of Oak that states no policy', () => {
  const path = '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json';
  const document: unknown = JSON.parse(readFileSync(join(import.meta.dirname, path), 'utf8'));

  /** Each object of the document with the keys that lead to it. It is read as JSON alone. */
  function objectsIn(value: unknown, ...keys: readonly string[]): (readonly [string[], object])[] {
    return typeof value === 'object' && value !== null
      ? [
          [[...keys], value] as const,
          ...Object.entries(value).flatMap(([key, member]) => objectsIn(member, ...keys, key)),
        ]
      : [];
  }
  const unstatedIn = (value: unknown): readonly object[] =>
    objectsIn(value)
      .map(([, one]) => one)
      .filter((one) => 'type' in one && one.type === 'object' && !('additionalProperties' in one));

  /** The outermost schemas: named, or carried by a parameter or by content. */
  const outermost = objectsIn(document).filter(
    ([keys]) =>
      (keys.at(-1) === 'schema' && !keys.slice(0, -1).includes('schema')) ||
      (keys.length === 3 && keys[0] === 'components' && keys[1] === 'schemas'),
  );
  const holders = outermost.flatMap(([, schema]) => (unstatedIn(schema).length > 0 ? schema : []));

  it('is 17 objects, 16 of them beside `oneOf`', () => {
    const unstated = unstatedIn(document);

    expect(outermost).toHaveLength(206);
    expect(unstated).toHaveLength(17);
    expect(unstated.filter((one) => 'oneOf' in one)).toHaveLength(16);
    expect(holders.flatMap(unstatedIn)).toHaveLength(17);
  });

  it('stands as it is or is closed, and no more, over the whole of Oak', () => {
    const schemas = outermost.map(([keys, schema], index): [string, object] => [
      keys[0] === 'components' ? String(keys[2]) : `at ${String(index)}`,
      schema,
    ]);
    const { places, root } = given(closeObjects(readRoot(Object.fromEntries(schemas))));

    expect(root.definitions.shape).toHaveLength(206);
    expect(places).toHaveLength(1);
    expect(writeZodModule(root)).toMatchObject({ ok: true });
  });

  it('decides every sample as Ajv does', async () => {
    const decided = await Promise.all(
      holders.map(async (schema) => disagreements(compileClosed({ only: schema }))),
    );

    expect(decided.flat()).toEqual([]);
  });
});

describe('where each answer is given', () => {
  const part = (keys: readonly string[], required: readonly string[] = []) => ({
    fields: fields(Object.fromEntries(keys.map((key) => [key, STRING])), required),
  });
  const loose = (...keys: string[]): Shape => object(part(keys));
  const strict = (...keys: string[]): Shape => object({ ...part(keys), rest: NONE });
  const one = (...of: AtLeastOne<Shape>): Shape => ({ kind: 'one', of });
  const some = (...of: AtLeastOne<Shape>): Shape => ({ kind: 'some', of });
  const tag = (value: string, more: Partial<ObjectPart> = {}): Shape =>
    object({
      ...more,
      fields: new Map([
        ['tag', { presence: 'required', shape: { kind: 'values', values: [constantOf(value)] } }],
        ...(more.fields ?? []),
      ]),
    });
  const [A, B, C] = [at(named('A')), at(named('B')), at(named('C'))];
  const branch = (index: number) => ({ step: 'branch', index });
  const empty = readRoot({});

  function answer(shapes: Readonly<Record<string, Shape>>): unknown {
    const shape = Object.entries(shapes).map(([name, is]) => ({
      id: at(named(name)),
      aliases: [],
      is,
    }));
    const result = closeObjects({ ...empty, definitions: { ...empty.definitions, shape } });
    return result.ok
      ? { closed: result.value.places }
      : { refused: result.error.map((refusal) => refusal.at) };
  }

  it('leaves what is said where it was stated, beside a composition and inside it', () => {
    const shut = object({ fields: fields({ a: STRING }), rest: NONE });
    const inside: Shape = { kind: 'said', said: { title: 'Inside' }, of: shut };
    const is: Shape = { kind: 'said', said: { description: 'Beside' }, of: all(inside) };
    const shape = [{ id: A, aliases: [], is }];
    const closedRoot = given(
      closeObjects({ ...empty, definitions: { ...empty.definitions, shape } }),
    ).root;

    expect(closedRoot.definitions.shape).toEqual(shape);
  });

  it.each<readonly [string, Shape, readonly unknown[]]>([
    ['an object beside closed branches', all(object({}), one(strict('a'), strict('b'))), []],
    ['an object with keys of its own', all(loose('a'), one(strict('a'), strict('a', 'b'))), []],
    ['an object beside an open one that is closed', all(object({}), loose('a')), [[branch(1)]]],
    ['branches inside a closure its source states', closed(one(loose('a'), loose('b'))), []],
    ['each branch, told apart', some(tag('x'), tag('y')), [[branch(0)], [branch(1)]]],
    [
      'a choice inside a branch told apart',
      some(STRING, one(tag('x'), tag('y'))),
      [
        [branch(1), branch(0)],
        [branch(1), branch(1)],
      ],
    ],
    [
      'what is inside a branch told apart',
      one(tag('x', { fields: fields({ k: array({ after: loose('a') }) }), rest: NONE }), tag('y')),
      [[branch(0), { step: 'field', name: 'k' }, { step: 'after' }], [branch(1)]],
    ],
  ])('closes what it must: %s', (_what, shape, steps) => {
    expect(answer({ A: shape })).toEqual({
      closed: steps.map((each) => ({ definition: A, steps: each })),
    });
  });

  it.each<readonly [string, Shape, readonly unknown[]]>([
    ['any, each with a key of its own', some(loose('a'), loose('b')), [[branch(0)], [branch(1)]]],
    ['one, beside a wider one', one(loose('a'), strict('a', 'b')), [[branch(0)]]],
    ['beside a branch that says nothing of objects', some(loose('a'), EVERY), [[branch(0)]]],
    ['an object beside such a branch', all(object({}), some(strict('a'), EVERY)), [[branch(0)]]],
    ['all of several', all(loose('a'), loose('b')), [[branch(0)], [branch(1)]]],
    [
      'an object with keys of its own, beside open branches',
      all(loose('a'), one(tag('x'), tag('y'))),
      [[branch(0)], [branch(1), branch(0)], [branch(1), branch(1)]],
    ],
    ['told apart by a key that one may lack', one(tag('x'), loose('tag', 'b')), [[branch(0)]]],
    [
      'inside branches not told apart',
      some(
        object({ fields: fields({ k: loose('a') }), rest: NONE }),
        object({ fields: fields({ k: loose('b') }), rest: NONE }),
      ),
      [
        [branch(0), { step: 'field', name: 'k' }],
        [branch(1), { step: 'field', name: 'k' }],
      ],
    ],
    ['in a negation', { kind: 'not', of: loose('a') }, [[{ step: 'negated' }]]],
    ['in the names of keys', object({ rest: NONE, names: loose('a') }), [[{ step: 'names' }]]],
    [
      'in a pattern of keys',
      object({
        rest: NONE,
        patterns: [
          { pattern: pattern('^a'), shape: STRING },
          { pattern: pattern('^b'), shape: loose('a') },
        ],
      }),
      [[{ step: 'pattern', index: 1 }]],
    ],
    [
      'in the items that are counted',
      array({ contains: { shape: loose('a'), least: 1n } }),
      [[{ step: 'contains' }]],
    ],
  ])('refuses, and says where: %s', (_what, shape, steps) => {
    expect(answer({ A: shape })).toEqual({
      refused: steps.map((each) => ({ definition: A, steps: each })),
    });
  });

  it('refuses a component whose closing would change a choice, whatever else uses it', () => {
    const refused = { refused: [{ definition: C, steps: [] }] };
    const shapes = { A: one(ref(B), strict('a', 'b')), B: ref(C), C: loose('a') };
    const alone = array({ after: ref(C) });

    expect(answer(shapes)).toEqual(refused);
    expect(answer({ D: alone, C: shapes.C, B: shapes.B, A: shapes.A })).toEqual(refused);
  });

  it('closes a component that one choice may close, and not one that another may not', () => {
    const fits = one(ref(C), strict('a'));
    const changes = one(ref(C), strict('a', 'b'));

    expect(answer({ A: fits, C: loose('a') })).toEqual({ closed: [{ definition: C, steps: [] }] });
    expect(answer({ A: fits, B: changes, C: loose('a') })).toEqual({
      refused: [{ definition: C, steps: [] }],
    });
  });

  it('ends on a component that holds itself, alone or in a choice', () => {
    const tree = object({ fields: fields({ child: some(ref(A), STRING) }) });

    expect(answer({ A: tree })).toEqual({ closed: [{ definition: A, steps: [] }] });
    expect(answer({ A: one(ref(A), loose('a')) })).toEqual({
      refused: [{ definition: A, steps: [branch(1)] }],
    });
  });
});
