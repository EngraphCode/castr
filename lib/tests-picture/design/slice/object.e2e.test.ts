/**
 * Objects, from a document to output that is compiled and run.
 *
 * Each form is a named schema of one small document. Ajv reads the raw document, closed by
 * the judge and by no part of Castr, and must decide every sample as the Zod module does.
 * The compiler must find the Zod module's types and the written types the same.
 */

import { factory, isCallExpression, isPropertyAccessExpression } from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';

import { EVERY, NONE, STRING, array, at, fields, named, object, ref } from '../build.js';
import type { AtLeastOne, Shape } from '../model.js';
import { faultsIn } from '../root.js';
import type { Root } from '../root.js';

import { closeObjects } from './close.js';
import {
  MODES,
  broken,
  callInstead,
  compileSchemas,
  decide,
  disagreementsIn,
  objections,
  validatorAt,
} from './proof/agree.js';
import type { Change, Compiled } from './proof/agree.js';
import { readOperation } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Read } from './read/source.js';
import type { Result } from './result.js';
import { identifier, stringNode } from './tree.js';
import { unexpressible } from './write/refusal.js';
import { writeType } from './write/types/schema.js';
import type { Scope } from './write/types/scope.js';
import { writeZodModule } from './write/zod/module.js';

//#region the document

const TEXT = { type: 'string' };

const FORMS = {
  'optional keys': {
    type: 'object',
    properties: { a: TEXT, b: TEXT },
    required: ['a'],
    additionalProperties: false,
  },
  'no keys': { type: 'object', additionalProperties: false },
  'an empty list of keys': { type: 'object', properties: {}, additionalProperties: false },
  'extra keys': {
    type: 'object',
    propertyNames: { type: 'string' },
    additionalProperties: { type: 'string', enum: ['ogl-compatible', 'restricted'] },
  },
  'any name, by `true`': {
    type: 'object',
    properties: { a: TEXT },
    propertyNames: true,
    additionalProperties: false,
  },
  'any name, by no keyword': {
    type: 'object',
    propertyNames: {},
    additionalProperties: { type: 'string' },
  },
  'unstated, and nothing said': { type: 'object' },
  'unstated at every depth': {
    type: 'object',
    properties: {
      inner: { type: 'object', properties: { c: TEXT } },
      list: { type: 'array', items: { type: 'object', properties: { d: TEXT } } },
      note: { $ref: '#/components/schemas/unstated-and-named' },
    },
    required: ['inner'],
  },
  'unstated-and-named': { type: 'object', properties: { text: TEXT }, required: ['text'] },
  'unstated in extra keys': {
    type: 'object',
    additionalProperties: { type: 'object', properties: { e: TEXT } },
  },
};

const OPERATION = 'only';
const DOCUMENT = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'Objects', version: '1' },
  paths: {
    '/': { get: { operationId: OPERATION, responses: { '200': { description: 'Done' } } } },
  },
  components: { schemas: FORMS },
});

//#endregion
//#region read, closed and written

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function readRoot(): Root {
  const document = given(readText(DOCUMENT, 'json'));
  return given(readOperation(document, OPERATION, (node) => readSchema(node, document)));
}

const refer: Scope['refer'] = (to, from) => {
  const [step] = to.place;
  return step?.step === 'named'
    ? {
        ok: true,
        value: factory.createIndexedAccessTypeNode(
          factory.createTypeReferenceNode(identifier('components')),
          factory.createLiteralTypeNode(stringNode(step.name)),
        ),
      }
    : unexpressible(from, 'references', 'the schema has no name');
};

function compileClosed(): Compiled {
  return compileSchemas(FORMS, (root) => given(closeObjects(root)).root);
}

/** Whether the schema with optional keys takes a value. A sample is JSON and holds no `undefined`. */
async function takesOptional(schemas: string, value: object): Promise<boolean> {
  const validator = await validatorAt({ schemas }, 'components', 'optional keys');
  return validator.safeParse(value).success;
}

//#endregion

/** A call of a method left out, so that what it was called on stands alone. */
function callDropped(method: string): Change {
  return (node) =>
    isCallExpression(node) &&
    isPropertyAccessExpression(node.expression) &&
    node.expression.name.text === method
      ? node.expression.expression
      : undefined;
}

describe('objects, from a document to compiled output', () => {
  let compiled: Compiled;

  beforeAll(() => {
    compiled = compileClosed();
  });

  it('decides every sample of every form as Ajv does', async () => {
    const decided = await decide(compiled);

    expect(decided.map(({ address }) => address)).toEqual(
      Object.keys(FORMS).map((name) => ['components', name]),
    );
    expect(disagreementsIn(decided)).toEqual([]);
  });

  describe.each(MODES)('%s', (_mode, exact) => {
    it('has the same types in Zod as in TypeScript', async () => {
      expect(await objections(compiled, exact)).toEqual([]);
    });
  });

  it('is caught by the samples where each object that states no policy is left open', async () => {
    const decided = await decide(
      compiled,
      broken(compiled.schemas, callInstead('strictObject', 'looseObject')),
    );
    const caught = decided.filter(({ disagreements }) => disagreements.length > 0);

    expect(caught.map(({ address }) => address[1])).toEqual(
      Object.keys(FORMS).filter(
        (name) => !['extra keys', 'any name, by no keyword'].includes(name),
      ),
    );
  });

  it('is caught by the samples where the schema of the extra keys is dropped', async () => {
    const decided = await decide(compiled, broken(compiled.schemas, callDropped('catchall')));

    expect(disagreementsIn(decided)).not.toEqual([]);
  });

  it('refuses an optional key given `undefined`, as a key stated wrongly', async () => {
    const loosened = broken(compiled.schemas, callInstead('exactOptional', 'optional'));

    expect(await takesOptional(compiled.schemas, { a: 's' })).toBe(true);
    expect(await takesOptional(compiled.schemas, { a: 's', b: undefined })).toBe(false);
    expect(await takesOptional(loosened, { a: 's', b: undefined })).toBe(true);
  });

  it('is caught by the compiler where `exactOptional` is `optional`', async () => {
    const schemas = broken(compiled.schemas, callInstead('exactOptional', 'optional'));

    expect(await objections({ ...compiled, schemas }, true)).not.toEqual([]);
  });
});

describe('what closing an object says', () => {
  const root = readRoot();

  /** The document, with these shapes as its named schemas. */
  function holding(shapes: Readonly<Record<string, Shape>>): Root {
    const shape = Object.entries(shapes).map(([name, is]) => ({
      id: at(named(name)),
      aliases: [],
      is,
    }));
    return { ...root, definitions: { ...root.definitions, shape } };
  }

  /** Each refusal's kind, definition and steps. */
  function refusals(shapes: Readonly<Record<string, Shape>>): readonly unknown[] {
    const result = closeObjects(holding(shapes));
    return result.ok
      ? []
      : result.error.map(({ kind, at: { definition, steps } }) => [kind, definition, steps]);
  }

  const one = (...of: AtLeastOne<Shape>): Shape => ({ kind: 'one', of });
  const stated = object({ fields: fields({ a: STRING }), rest: NONE });
  const wider = object({ fields: fields({ a: STRING, b: STRING }), rest: NONE });
  const open = object({ fields: fields({ a: STRING }) });
  const [A, B, C] = [at(named('A')), at(named('B')), at(named('C'))];

  it('lists every place it closed, and no object that states its policy', () => {
    const { places } = given(closeObjects(root));
    const depths = at(named('unstated at every depth'));

    expect(places).toHaveLength(6);
    expect(places).toEqual(
      expect.arrayContaining([
        { definition: at(named('unstated, and nothing said')), steps: [] },
        { definition: depths, steps: [] },
        { definition: depths, steps: [{ step: 'field', name: 'inner' }] },
        { definition: depths, steps: [{ step: 'field', name: 'list' }, { step: 'after' }] },
        { definition: at(named('unstated-and-named')), steps: [] },
        { definition: at(named('unstated in extra keys')), steps: [{ step: 'rest' }] },
      ]),
    );
  });

  it('gives a document that holds together, and closes nothing twice', () => {
    const closed = given(closeObjects(root)).root;

    expect(faultsIn(closed)).toEqual([]);
    expect(given(closeObjects(closed))).toEqual({ root: closed, places: [] });
  });

  it('leaves the document it was given as it was, for a writer to refuse', () => {
    const before = readRoot();
    closeObjects(before);

    expect(before).toEqual(root);
    expect(writeZodModule(before)).toMatchObject({ ok: false });
  });

  it.each<readonly [string, Shape, readonly unknown[]]>([
    ['as a branch', one(wider, open), [{ step: 'branch', index: 1 }]],
    [
      'in a key of a branch',
      one(object({ fields: fields({ k: array({ after: open }) }), rest: NONE }), wider),
      [{ step: 'branch', index: 0 }, { step: 'field', name: 'k' }, { step: 'after' }],
    ],
  ])('refuses an object that states no policy %s', (_where, shape, steps) => {
    expect(refusals({ A: shape })).toEqual([['NOT-YET-BUILT', A, steps]]);
  });

  it('refuses one that a choice reaches through references, in any order', () => {
    const refusal = [['NOT-YET-BUILT', C, []]];

    expect(refusals({ A: one(ref(B), wider), B: ref(C), C: open })).toEqual(refusal);
    expect(refusals({ C: open, B: ref(C), A: one(ref(B), wider) })).toEqual(refusal);
  });

  it('closes nothing in a choice whose objects all state their policy', () => {
    const shapes = { A: one(stated, ref(B)), B: stated };

    expect(given(closeObjects(holding(shapes)))).toEqual({ root: holding(shapes), places: [] });
  });
});

describe('what of an object is not built', () => {
  function readForm(schema: object): Read<Shape> {
    const node = given(readText(JSON.stringify(schema), 'json'));
    return readSchema(node, node);
  }

  it.each<readonly [string, Shape]>([
    ['extra keys beside named ones', object({ fields: fields({ a: STRING }), rest: STRING })],
    [
      'names that a pattern must hold',
      object({
        names: { kind: 'by-kind', kinds: { string: { length: { least: 1n } } } },
        rest: STRING,
      }),
    ],
  ])('both writers refuse %s', (_what, shape) => {
    const id = at(named('A'));
    const root = readRoot();
    const held = { ...root.definitions, shape: [{ id, aliases: [], is: shape }] };
    const refused = { ok: false, error: [{ kind: 'NOT-YET-BUILT', at: { definition: id } }] };

    expect(writeZodModule({ ...root, definitions: held })).toMatchObject(refused);
    expect(writeType(shape, { definition: id, steps: [] }, refer)).toMatchObject(refused);
  });

  it('names that refuse none are held, and one that says more is not taken for them', () => {
    const EVERY_NAME = object({ names: EVERY, rest: NONE });
    const naming = (propertyNames: unknown) =>
      readForm({ type: 'object', propertyNames, additionalProperties: false });

    expect(naming(true)).toMatchObject({ ok: true, value: EVERY_NAME });
    expect(naming({})).toMatchObject({ ok: true, value: EVERY_NAME });
    expect(naming(false)).toMatchObject({ ok: false, error: [{ kind: 'NOT-YET-BUILT' }] });
    expect(naming({ title: 'A name' }).ok).toBe(false);
  });

  it('the reader refuses an object its source opens', () => {
    expect(readForm({ type: 'object', additionalProperties: true })).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', at: { steps: ['additionalProperties'] } }],
    });
  });
});
