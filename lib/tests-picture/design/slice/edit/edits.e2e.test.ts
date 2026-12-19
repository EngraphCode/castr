/**
 * Edits of Oak's whole document, judged by what is written from the model before and after.
 *
 * An edit is right where the Zod, the types, the JSON Schema and the OpenAPI document all
 * carry it at the address it was made for, and say at every other what they said before.
 * So the two outputs are compared whole and every difference is named.
 */

import { readFileSync, rmSync } from 'node:fs';

import {
  ScriptTarget,
  createSourceFile,
  isInterfaceDeclaration,
  isObjectLiteralExpression,
  isPropertyAssignment,
  isPropertySignature,
  isSourceFile,
  isStringLiteral,
  isTypeLiteralNode,
  isVariableStatement,
} from 'typescript';
import type { Node, PropertyName, SourceFile } from 'typescript';
import { describe, expect, it } from 'vitest';

import { STRING, at, named, ref } from '../../build.js';
import { on, range } from '../../build-boundary.js';
import type { Shape, StatusCode } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Root } from '../../root.js';
import { closeObjects } from '../close.js';
import { readDocument } from '../read/boundary.js';
import { readSchema } from '../read/schema.js';
import { readText } from '../read/source.js';
import type { Result } from '../result.js';
import { writeJsonSchemas } from '../write/json-schema/document.js';
import { writeDocument } from '../write/openapi/document.js';
import { schemasOf } from '../write/openapi/schema.js';
import { writeTypesModule } from '../write/types/module.js';
import { folderOf, loadFrom, schemaAt } from '../write/zod/by-hand.js';
import { writeZodModule } from '../write/zod/module.js';

import { addProperty } from './add-property.js';
import type { Property } from './add-property.js';
import { addResponse } from './add-response.js';
import type { ResponseAddress } from './refusal.js';
import { selectOperations } from './select.js';

const TEXT = readFileSync(
  new URL(
    '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
    import.meta.url,
  ),
  'utf8',
);

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function read(text: string): Root {
  const source = given(readText(text, 'json'));
  return given(readDocument(source, (node) => readSchema(node, source)));
}

//#region what is written, as trees of names

type Tree = string | ReadonlyMap<string, Tree>;

function keyOf(name: PropertyName, file: SourceFile): string {
  return isStringLiteral(name) ? name.text : name.getText(file);
}

/** A printed module by its statements and, under each, its names. A schema is one text. */
function treeOfNode(node: Node, file: SourceFile): Tree {
  if (isSourceFile(node)) {
    return new Map(node.statements.map((one, index) => [String(index), treeOfNode(one, file)]));
  }
  if (isVariableStatement(node)) {
    return new Map(
      node.declarationList.declarations.map((one) => [
        one.name.getText(file),
        one.initializer === undefined ? '' : treeOfNode(one.initializer, file),
      ]),
    );
  }
  if (isObjectLiteralExpression(node)) {
    return new Map(
      node.properties.map((one, index) =>
        isPropertyAssignment(one)
          ? [keyOf(one.name, file), treeOfNode(one.initializer, file)]
          : [String(index), one.getText(file)],
      ),
    );
  }
  if (isInterfaceDeclaration(node)) {
    return new Map([[node.name.text, membersOf(node.members, file)]]);
  }
  return isTypeLiteralNode(node) ? membersOf(node.members, file) : node.getText(file);
}

function membersOf(members: readonly Node[], file: SourceFile): Tree {
  return new Map(
    members.map((one, index) =>
      isPropertySignature(one) && one.type !== undefined
        ? [keyOf(one.name, file), treeOfNode(one.type, file)]
        : [String(index), one.getText(file)],
    ),
  );
}

function treeOfModule(text: string): Tree {
  const file = createSourceFile('module.ts', text, ScriptTarget.ESNext, true);
  return treeOfNode(file, file);
}

/** A written value by its keys. Text for anything that has none, so that order counts. */
function treeOfValue(value: unknown): Tree {
  if (typeof value !== 'object' || value === null) {
    return JSON.stringify(value) ?? 'nothing';
  }
  const entries = value instanceof Map ? [...value] : Object.entries(value);
  return new Map(entries.map(([key, member]) => [String(key), treeOfValue(member)]));
}

type Places = readonly (readonly string[])[];

/** Each place where two trees differ, as deep as it can be said; order is a difference. */
function differences(
  before: Tree | undefined,
  after: Tree | undefined,
  path: readonly string[] = [],
): Places {
  if (typeof before !== 'object' || typeof after !== 'object') {
    return before === after ? [] : [path];
  }
  const shared = [...before.keys()].filter((key) => after.has(key));
  const inItsOrder = [...after.keys()].filter((key) => before.has(key));
  const moved = shared.some((key, index) => key !== inItsOrder[index]);
  return [
    ...(moved ? [path] : []),
    ...[...new Set([...before.keys(), ...after.keys()])].flatMap((key) =>
      differences(before.get(key), after.get(key), [...path, key]),
    ),
  ];
}

interface Outputs {
  readonly zod: string;
  readonly trees: ReadonlyMap<string, Tree>;
}

function written(root: Root): Outputs {
  expect(faultsIn(root)).toEqual([]);
  const { root: closed } = given(closeObjects(root));
  const zod = given(writeZodModule(closed));
  const openapi = writeDocument(closed, schemasOf(closed));
  return {
    zod,
    trees: new Map([
      ['zod', treeOfModule(zod)],
      ['types', treeOfModule(given(writeTypesModule(closed)))],
      ['json schema', treeOfValue(given(writeJsonSchemas(closed)).root)],
      ['openapi', treeOfValue(given(openapi))],
    ]),
  };
}

/** For each output, the places where it is not what it was. */
function changed(before: Outputs, after: Outputs): Record<string, Places> {
  return Object.fromEntries(
    [...before.trees].map(([name, tree]) => [name, differences(tree, after.trees.get(name))]),
  );
}

/** The operations a difference is at: those of Oak's whose name or path stands in it. */
function operationsIn(places: Record<string, Places>): readonly string[] {
  const names = ROOT.definitions.operation.map(({ is }) => is.name ?? '');
  return [...new Set(Object.values(places).flat(2))].filter((step) => names.includes(step));
}

//#endregion

const ROOT = read(TEXT);
const BEFORE = written(ROOT);

const JSON_TYPE = 'application/json';
const URL_TEXT: Shape = {
  kind: 'said',
  said: { description: 'Where the resource is on Oak’s website' },
  of: {
    kind: 'by-kind',
    kinds: { string: { format: { name: 'uri', whose: 'shared' } } },
  },
};
const OAK_URL: Property = {
  name: 'oakUrl',
  field: { presence: 'required', shape: URL_TEXT },
  referenced: 'refuse',
};

function of(name: string, code: StatusCode = 200): ResponseAddress {
  return { operation: { by: 'name', name }, on: on(code), mediaType: JSON_TYPE };
}

/** Whether the Zod written of a response accepts each value. */
async function accepts(
  { zod }: Outputs,
  operation: string,
  values: readonly unknown[],
): Promise<readonly boolean[]> {
  const folder = folderOf({ 'module.mjs': zod });
  try {
    const module = await loadFrom(folder, 'module.mjs');
    const schema = schemaAt(module, 'operations', operation, 'responses', '200', JSON_TYPE);
    return values.map((value) => schema.safeParse(value).success);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const KEY_STAGES = 'getKeyStagesGetKeyStages';
const KEY_STAGE = { slug: 'ks1', title: 'Key Stage 1' };
const oakUrl = 'https://www.thenational.academy/teachers/key-stages/ks1';

describe('a property added to one response', () => {
  const edited = given(addProperty(ROOT, of(KEY_STAGES), OAK_URL));
  const after = written(edited);

  it('is in all four outputs there, and nothing else in any of them changes', () => {
    // The second address, by name, leads to what is at the first: the Zod says so and is unchanged.
    const schema = ['responses', '/key-stages', 'get', '200', JSON_TYPE];
    const again = ['operations', KEY_STAGES, 'responses', '200', JSON_TYPE];
    const inOpenApi = ['paths', '/key-stages', 'get', 'responses', '200', 'content', JSON_TYPE];
    const places = changed(BEFORE, after);

    expect(places['zod']?.map((path) => path.slice(1))).toEqual([schema]);
    expect(places['types']?.map((path) => path.slice(1, 5))).toEqual([
      ['operations', KEY_STAGES, 'responses', '200'],
    ]);
    expect(places['json schema']).toEqual(
      [schema, again].flatMap((address) => {
        const items = [
          ...address.flatMap((step) => ['members', step]),
          'written',
          'schema',
          'items',
        ];
        return [
          [...items, 'properties', 'oakUrl'],
          [...items, 'required', '2'],
        ];
      }),
    );
    expect(places['openapi']).toEqual([
      [...inOpenApi, 'schema', 'items', 'properties', 'oakUrl'],
      [...inOpenApi, 'schema', 'items', 'required', '2'],
    ]);
  });

  it('is asked for by the Zod of that response', async () => {
    const values = [[{ ...KEY_STAGE, oakUrl }], [KEY_STAGE], [{ ...KEY_STAGE, oakUrl: 'ks1' }]];

    expect(await accepts(BEFORE, KEY_STAGES, values)).toEqual([false, true, false]);
    expect(await accepts(after, KEY_STAGES, values)).toEqual([true, false, false]);
  });

  it('leaves the document it was given as it was', () => {
    expect(changed(BEFORE, written(ROOT))).toEqual({
      zod: [],
      types: [],
      'json schema': [],
      openapi: [],
    });
  });

  it('and a change to a sibling operation as well is caught', () => {
    const both = given(addProperty(edited, of('getThreadsGetAllThreads'), OAK_URL));

    expect(operationsIn(changed(BEFORE, after))).toEqual([KEY_STAGES]);
    expect(new Set(operationsIn(changed(BEFORE, written(both))))).toEqual(
      new Set([KEY_STAGES, 'getThreadsGetAllThreads']),
    );
  });

  it('is in each branch, where the items are a choice of objects', () => {
    const units = 'getSequencesGetSequenceUnits';
    const root = given(addProperty(ROOT, of(units), OAK_URL));
    const places = changed(BEFORE, written(root));

    expect(operationsIn(places)).toEqual([units]);
    expect(places['openapi']?.map((path) => path.slice(-4))).toEqual(
      ['0', '1', '2'].flatMap((branch) => [
        ['anyOf', branch, 'properties', 'oakUrl'],
        ['anyOf', branch, 'required', expect.any(String)],
      ]),
    );
  });

  it('can be optional', async () => {
    const field = { presence: 'optional', shape: URL_TEXT } as const;
    const root = given(addProperty(ROOT, of(KEY_STAGES), { ...OAK_URL, field }));

    expect(
      await accepts(written(root), KEY_STAGES, [[{ ...KEY_STAGE, oakUrl }], [KEY_STAGE]]),
    ).toEqual([true, true]);
  });
});

describe('a property added to a response that refers to a shared schema', () => {
  const NOT_FOUND = of(KEY_STAGES, 400);

  it('is refused where the caller says so, naming every operation that shares it', () => {
    const refused = addProperty(ROOT, NOT_FOUND, OAK_URL);

    expect(refused).toMatchObject({ ok: false, error: [{ kind: 'SHARED' }] });
    expect(refused.ok ? [] : refused.error).toMatchObject([
      { why: { sharedWith: { length: 30 } } },
    ]);
  });

  it('is on a copy of it, so that only this operation changes', () => {
    const root = given(addProperty(ROOT, NOT_FOUND, { ...OAK_URL, referenced: 'copy' }));
    const places = changed(BEFORE, written(root));

    expect(operationsIn(places)).toEqual([KEY_STAGES]);
    expect(places['openapi']?.every((path) => path.slice(0, 5).includes('/key-stages'))).toBe(true);
    expect(places['openapi']).not.toEqual([]);
  });

  it('is on the schema itself where the caller chooses to change every use', () => {
    const root = given(addProperty(ROOT, NOT_FOUND, { ...OAK_URL, referenced: 'every use' }));

    expect(changed(BEFORE, written(root))['openapi']?.map((path) => path.slice(0, 3))).toEqual([
      ['components', 'schemas', 'error.BAD_REQUEST'],
      ['components', 'schemas', 'error.BAD_REQUEST'],
    ]);
  });
});

describe('a property that cannot be added is refused where it was asked for', () => {
  it.each([
    ['an unknown operation', of('getNothing'), 'UNKNOWN-OPERATION'],
    [
      'an unknown path',
      {
        ...of(KEY_STAGES),
        operation: { by: 'address', path: '/nothing', method: { method: 'get' } },
      },
      'UNKNOWN-OPERATION',
    ],
    ['an unknown status', of(KEY_STAGES, 418), 'UNKNOWN-RESPONSE'],
    ['an unknown media type', { ...of(KEY_STAGES), mediaType: 'text/csv' }, 'UNKNOWN-MEDIA-TYPE'],
    ['a list of text', of('getSubjectsGetAllSubjects'), 'NO-OBJECT'],
    [
      'a map, whose keys have a schema',
      of('getKeyStageSubjectLessonsGetKeyStageSubjectLessonRestrictions'),
      'NOT-YET-BUILT',
    ],
  ] satisfies readonly (readonly [string, ResponseAddress, string])[])(
    '%s',
    (_what, address, kind) => {
      expect(addProperty(ROOT, address, OAK_URL)).toMatchObject({
        ok: false,
        error: [{ kind, why: { asked: address } }],
      });
    },
  );

  it('a name the object has, with the steps to the object', () => {
    expect(addProperty(ROOT, of(KEY_STAGES), { ...OAK_URL, name: 'slug' })).toMatchObject({
      ok: false,
      error: [
        { kind: 'CLASH', at: { steps: [{ step: 'after' }, { step: 'field', name: 'slug' }] } },
      ],
    });
  });

  it('a shape that refers to nothing the document holds', () => {
    const field = { presence: 'required', shape: ref(at(named('nothing'))) } as const;

    expect(addProperty(ROOT, of(KEY_STAGES), { ...OAK_URL, field })).toMatchObject({
      ok: false,
      error: [{ kind: 'DOES-NOT-HOLD-TOGETHER', why: { fault: { fault: 'dangling' } } }],
    });
  });
});

describe('a property added to an object beside a choice', () => {
  const branch = (key: string): object => ({
    type: 'object',
    properties: { [key]: { type: 'string' } },
    required: [key],
    additionalProperties: false,
  });
  const document = (schema: object): Root =>
    read(
      JSON.stringify({
        openapi: '3.1.0',
        info: { title: 'A choice', version: '1' },
        paths: {
          '/': {
            get: {
              operationId: 'only',
              responses: {
                '200': { description: 'Done', content: { [JSON_TYPE]: { schema } } },
              },
            },
          },
        },
      }),
    );

  it('is in every branch, so that each is the one it was', async () => {
    const root = document({ type: 'object', oneOf: [branch('a'), branch('b')] });
    const after = written(given(addProperty(root, of('only'), OAK_URL)));
    const values = [{ a: '', oakUrl }, { b: '', oakUrl }, { a: '' }, { a: '', b: '', oakUrl }];

    expect(await accepts(after, 'only', values)).toEqual([true, true, false, false]);
  });

  it('passes by a branch that is no object', async () => {
    const root = document({ anyOf: [branch('a'), { type: 'null' }] });
    const after = written(given(addProperty(root, of('only'), OAK_URL)));

    expect(await accepts(after, 'only', [{ a: '', oakUrl }, { a: '' }, null])).toEqual([
      true,
      false,
      true,
    ]);
  });
});

describe('a response added to an operation', () => {
  const NOT_FOUND = {
    on: on(404),
    description: 'There are no key stages',
    content: [
      {
        range: range('application', 'json'),
        shape: ref(at(named('error.NOT_FOUND'))),
      },
    ],
  };
  const RATE = 'getRateLimitGetRateLimit';

  it('is in all four outputs there, and nothing else in any of them changes', () => {
    const root = given(
      addResponse(ROOT, { by: 'name', name: RATE }, { ...NOT_FOUND, on: on(410) }),
    );
    const places = changed(BEFORE, written(root));

    // The Zod and the JSON Schema list every response's headers, of which this has none.
    const names = ['responses', 'headers'];
    const registries = names.map((name) => [name, '/rate-limit', 'get', '410']);
    const again = names.map((name) => ['operations', RATE, name, '410']);
    expect(places['zod']?.map((path) => path.slice(1))).toEqual(registries);
    expect(places['json schema']).toEqual(
      [...registries, ...again].map((path) => path.flatMap((step) => ['members', step])),
    );
    expect(places['types']?.map((path) => path.slice(1))).toEqual([
      ['operations', RATE, 'responses', '410'],
    ]);
    expect(places['openapi']).toEqual([['paths', '/rate-limit', 'get', 'responses', '410']]);
  });

  it('is refused where the operation has one at that status, or is not there', () => {
    expect(addResponse(ROOT, { by: 'name', name: KEY_STAGES }, NOT_FOUND)).toMatchObject({
      ok: false,
      error: [{ kind: 'CLASH', why: { asked: { on: on(404) } } }],
    });
    expect(addResponse(ROOT, { by: 'name', name: 'getNothing' }, NOT_FOUND)).toMatchObject({
      ok: false,
      error: [{ kind: 'UNKNOWN-OPERATION' }],
    });
  });
});

describe('operations chosen', () => {
  const RESTRICTED = [
    {
      by: 'address',
      path: '/key-stages/{keyStage}/subject/{subject}/check-restricted',
      method: { method: 'get' },
    },
    { by: 'name', name: 'getLessonsPostCheckRestrictedLessons' },
  ] as const;

  it('are dropped, by address and by name, and the rest say what they said', () => {
    const root = given(
      selectOperations(ROOT, { which: 'drop', operations: RESTRICTED, unused: 'drop' }),
    );

    expect(root.definitions.operation).toHaveLength(30);
    expect(changed(BEFORE, written(root))['openapi']).toEqual([
      ['paths', '/key-stages/{keyStage}/subject/{subject}/check-restricted'],
      ['paths', '/lessons/check-restricted'],
    ]);
  });

  const ONLY = {
    which: 'keep',
    operations: [{ by: 'name', name: 'getRateLimitGetRateLimit' }],
  } as const;

  it('are kept, with the schemas nothing uses any more dropped or kept as asked', () => {
    const names = (unused: 'drop' | 'keep'): number => {
      const root = given(selectOperations(ROOT, { ...ONLY, unused }));
      written(root);
      expect(root.definitions.operation).toHaveLength(1);
      return root.definitions.shape.length;
    };

    const used = ROOT.definitions.operation.find(({ is }) => is.name === ONLY.operations[0].name);
    expect(used?.is.responses).toHaveLength(1 + names('drop'));
    expect(names('keep')).toBe(3);
  });

  it('a schema nothing used before is not dropped', () => {
    const unused = { id: at(named('unused')), aliases: [], is: STRING };
    const { definitions } = ROOT;
    const root = {
      ...ROOT,
      definitions: { ...definitions, shape: [...definitions.shape, unused] },
    };
    const { definitions: left } = given(selectOperations(root, { ...ONLY, unused: 'drop' }));

    expect(left.shape).toContain(unused);
  });

  it('are refused where the document has none of that name', () => {
    expect(
      selectOperations(ROOT, {
        which: 'drop',
        operations: [...RESTRICTED, { by: 'name', name: 'getNothing' }],
        unused: 'drop',
      }),
    ).toMatchObject({
      ok: false,
      error: [
        { kind: 'UNKNOWN-OPERATION', why: { operation: { by: 'name', name: 'getNothing' } } },
      ],
    });
  });
});
