/**
 * The module of types, held to what the compiler and a client of `openapi-fetch` make of
 * it: first for a document written by hand, then for one operation of Oak's document.
 *
 * Assignability alone would pass a module of `any` or `never`, so each type is compared by
 * identity, and every misuse of the client must be refused.
 */

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  createPrinter,
  createProgram,
  createSourceFile,
  factory,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
  isNumericLiteral,
  isSourceFile,
  transform,
  visitEachChild,
  visitNode,
} from 'typescript';
import type { Api, Carried, ContentEntry, Use } from '../../../boundary.js';
import type { Node } from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { NONE, STRING, array, at, fields, named, object, ref } from '../../../build.js';
import { NOTHING, address, method, on, range } from '../../../build-boundary.js';
import { constantOf } from '../../../exact.js';
import type { DefinitionId, ParameterLocation, Shape, Status } from '../../../model.js';
import { faultsIn, partsOf } from '../../../root.js';
import type { Defined, Definitions, Kind, Root } from '../../../root.js';
import { readOperation } from '../../read/boundary.js';
import { readSchema } from '../../read/schema.js';
import { readText } from '../../read/source.js';
import type { Result } from '../../result.js';
import type { WriterRefusal } from '../refusal.js';
import { writeZodModule } from '../zod/module.js';

import { writeTypesModule } from './module.js';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

//#region a document written by hand

type Is<K extends Kind> = Defined<K>['is'];

/** The identity of a thing that stands where it is used. Only its being unique matters. */
function inPlace(name: string): DefinitionId {
  return at({ step: 'data', path: [name] });
}

function held<K extends Kind>(id: DefinitionId, is: Is<K>): Defined<K> {
  return { id, aliases: [], is };
}

function useOf<K extends Kind>(kind: K, to: DefinitionId): Use<K> {
  return { edge: { kind, target: { state: 'resolved', to } } };
}

function closed(shapes: Record<string, Shape>, required: readonly string[]): Shape {
  return object({ fields: fields(shapes, required), rest: NONE });
}

function byShape(shape: Shape, location: ParameterLocation = 'header'): Carried {
  const style = location === 'query' || location === 'cookie' ? 'form' : 'simple';
  return { by: 'shape', shape, styled: { style, explode: false, reserved: false } };
}

const CARRIER = { deprecated: false, examples: NOTHING, extensions: NOTHING };

function parameter(
  name: string,
  location: ParameterLocation,
  required: boolean,
  shape: Shape = STRING,
): Is<'parameter'> {
  const carried = byShape(shape, location);
  return { ...CARRIER, name, location, required, mayBeEmpty: false, carried };
}

function header(required: boolean): Is<'header'> {
  return { ...CARRIER, required, carried: byShape(STRING) };
}

function media(whole: Shape): Is<'media'> {
  return { whole, examples: NOTHING, extensions: NOTHING };
}

function json(name: string): ContentEntry {
  return {
    range: range('application', 'json'),
    media: useOf('media', inPlace(name)),
  };
}

function response(more: Partial<Is<'response'>> = {}): Is<'response'> {
  return { headers: NOTHING, content: [], follows: NOTHING, extensions: NOTHING, ...more };
}

function operation(more: Partial<Is<'operation'>>): Is<'operation'> {
  return {
    tags: [],
    parameters: [],
    responses: [],
    callbacks: NOTHING,
    responsesExtensions: NOTHING,
    deprecated: false,
    extensions: NOTHING,
    ...more,
  };
}

function item(more: Partial<Is<'path-item'>>): Is<'path-item'> {
  return { parameters: [], operations: [], extensions: NOTHING, ...more };
}

function parameters(...names: readonly string[]): readonly Use<'parameter'>[] {
  return names.map((name) => useOf('parameter', inPlace(name)));
}

function answers(
  ...given: readonly (readonly [Status, string])[]
): NonNullable<Is<'operation'>['responses']> {
  return given.map(([status, name]) => ({
    on: status,
    response: useOf('response', inPlace(name)),
  }));
}

const FIFTIES: Status = { status: 'class', hundreds: 5 };
const REST: Status = { status: 'rest' };
const THING = at(named('a.Thing'));
const PROBLEM = at(named('Problem'));

const API: Api = {
  title: 'Things',
  version: '1',
  servers: [],
  security: [],
  tags: [],
  paths: [
    {
      path: address('/things/', { variable: 'id' }),
      item: useOf('path-item', inPlace('one thing')),
    },
    {
      path: address('/things'),
      item: useOf('path-item', inPlace('things')),
    },
  ],
  webhooks: NOTHING,
  informationExtensions: NOTHING,
  componentsExtensions: NOTHING,
  pathsExtensions: NOTHING,
  extensions: NOTHING,
};

const PROBLEM_HELD = held<'shape'>(PROBLEM, closed({ message: STRING }, ['message']));

const DEFINITIONS: Definitions = {
  shape: [
    held(
      THING,
      closed(
        {
          id: STRING,
          kind: { kind: 'values', values: [constantOf('a'), constantOf('b')] },
          parts: array({ after: ref(THING) }),
        },
        ['id'],
      ),
    ),
    PROBLEM_HELD,
  ],
  'path-item': [
    held(
      inPlace('one thing'),
      item({
        parameters: parameters('shared id', 'session'),
        operations: [
          { method: method('get'), operation: useOf('operation', inPlace('get a thing')) },
        ],
      }),
    ),
    held(
      inPlace('things'),
      item({
        operations: [
          { method: method('post'), operation: useOf('operation', inPlace('make a thing')) },
          { method: method('patch'), operation: useOf('operation', inPlace('change things')) },
        ],
      }),
    ),
  ],
  operation: [
    held(
      inPlace('get a thing'),
      operation({
        name: 'get-a-thing',
        summary: 'One thing',
        parameters: parameters('id', 'verbose', 'trace', 'accept'),
        responses: answers(
          [on(200), 'found'],
          [on(302), 'moved'],
          [on(404), 'failed'],
          [FIFTIES, 'failed'],
        ),
      }),
    ),
    held(
      inPlace('make a thing'),
      operation({
        name: 'makeThing',
        body: useOf('body', inPlace('needed')),
        responses: answers([on(201), 'found'], [REST, 'failed']),
      }),
    ),
    held(
      inPlace('change things'),
      operation({
        body: useOf('body', inPlace('not needed')),
        responses: answers([on(204), 'done']),
      }),
    ),
  ],
  parameter: [
    held(inPlace('shared id'), parameter('id', 'path', true)),
    held(
      inPlace('id'),
      parameter('id', 'path', true, { kind: 'values', values: [constantOf('x'), constantOf('y')] }),
    ),
    held(inPlace('session'), parameter('session', 'cookie', false)),
    held(inPlace('verbose'), parameter('verbose', 'query', false)),
    held(inPlace('trace'), parameter('X-Trace', 'header', true)),
    held(inPlace('accept'), parameter('accept', 'header', true)),
  ],
  header: [
    held(inPlace('rate'), header(true)),
    held(inPlace('location'), header(false)),
    held(inPlace('content type'), header(true)),
  ],
  body: [
    held(inPlace('needed'), { required: true, content: [json('thing')], extensions: NOTHING }),
    held(inPlace('not needed'), {
      required: false,
      content: [json('thing')],
      extensions: NOTHING,
    }),
  ],
  media: [held(inPlace('thing'), media(ref(THING))), held(inPlace('problem'), media(ref(PROBLEM)))],
  response: [
    held(
      inPlace('found'),
      response({
        headers: new Map([
          ['X-Rate', useOf('header', inPlace('rate'))],
          ['content-type', useOf('header', inPlace('content type'))],
        ]),
        content: [json('thing')],
      }),
    ),
    held(
      inPlace('moved'),
      response({ headers: new Map([['Location', useOf('header', inPlace('location'))]]) }),
    ),
    held(inPlace('failed'), response({ content: [json('problem')] })),
    held(inPlace('done'), response()),
  ],
  example: [],
  follow: [],
  callback: [],
  scheme: [],
  tag: [],
};

function root(definitions: Partial<Definitions> = {}, api: Partial<Api> = {}): Root {
  return {
    entry: { entry: 'api', api: { ...API, ...api } },
    definitions: { ...DEFINITIONS, ...definitions },
    resources: [{ id: THING.resource, dynamicAnchors: new Map() }],
    record: { written: [], places: [], closed: [], ignored: [], unsaid: [] },
  };
}

//#endregion
//#region compiling

const TEMPORARY = join(import.meta.dirname, '../../../../.tmp');
let directory = '';

const HEAD = `
import createClient from 'openapi-fetch';
import type { paths, operations, components, webhooks, $defs } from './types';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const client = createClient<paths>({ baseUrl: 'https://example.com' });
export type Five = [paths, operations, components, webhooks, $defs];
`;

/** What the compiler objects to in a module of types and a program that uses it. */
function objections(
  types: string,
  program: string,
  exactOptionalPropertyTypes: boolean,
  beside: Readonly<Record<string, string>> = {},
  imports = '',
): readonly string[] {
  const folder = mkdtempSync(join(directory, 'module-'));
  const files = {
    ...beside,
    'types.ts': types,
    'program.ts': `${imports}${HEAD}\nexport async function use(): Promise<void> {\n${program}\n}\nvoid client;\n`,
  };
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(join(folder, name), text);
  }
  const compiled = createProgram(
    Object.keys(files).map((name) => join(folder, name)),
    {
      strict: true,
      exactOptionalPropertyTypes,
      noEmit: true,
      target: ScriptTarget.ESNext,
      lib: ['lib.esnext.d.ts', 'lib.dom.d.ts'],
      module: ModuleKind.ESNext,
      moduleResolution: ModuleResolutionKind.Bundler,
      types: [],
      skipLibCheck: true,
    },
  );
  return getPreEmitDiagnostics(compiled).map(({ messageText }) =>
    flattenDiagnosticMessageText(messageText, ' '),
  );
}

/**
 * The module with its statuses written as text, which no client looks them up by. The
 * compiler calls the two modules' types one, so only their keys and a client tell them apart.
 */
function textStatuses(types: string): string {
  const { transformed } = transform(
    createSourceFile('broken.ts', types, ScriptTarget.ESNext, true),
    [
      (context) => (file) => {
        const visit = (node: Node): Node =>
          isNumericLiteral(node)
            ? factory.createStringLiteral(node.text)
            : visitEachChild(node, visit, context);
        return visitNode(file, visit, isSourceFile);
      },
    ],
  );
  return transformed.map((file) => createPrinter().printFile(file)).join('');
}

beforeAll(() => {
  mkdirSync(TEMPORARY, { recursive: true });
  directory = mkdtempSync(join(TEMPORARY, 'types-module-'));
});

afterAll(() => {
  rmSync(directory, { recursive: true, force: true });
});

//#endregion

/** Every row of Appendix B.4 that this document has a construct for, written out by hand. */
const ROWS = `
  type Thing = { id: string; kind?: 'a' | 'b'; parts?: components['schemas']['a.Thing'][] };
  type Problem = { message: string };
  type NoParameters = { query?: never; header?: never; path?: never; cookie?: never };
  type Failed = { headers?: never; content: { 'application/json': components['schemas']['Problem'] } };
  type Found = {
    headers: { 'X-Rate': string };
    content: { 'application/json': components['schemas']['a.Thing'] };
  };
  type GetAThing = {
    parameters: {
      query?: { verbose?: string };
      header: { 'X-Trace': string };
      path: { id: 'x' | 'y' };
      cookie?: { session?: string };
    };
    requestBody?: never;
    responses: {
      200: Found;
      302: { headers: { Location?: string }; content?: never };
      404: Failed;
      '5XX': Failed;
    };
  };
  type Sent = { content: { 'application/json': components['schemas']['a.Thing'] } };
  type MakeThing = {
    parameters: NoParameters;
    requestBody: Sent;
    responses: { 201: Found; default: Failed };
  };
  type ChangeThings = {
    parameters: NoParameters;
    requestBody?: Sent;
    responses: { 204: { headers?: never; content?: never } };
  };
  const rows: [
    Same<components['schemas']['Problem'], Problem>,
    Same<components['schemas']['a.Thing'], Thing>,
    Same<keyof components, 'schemas'>,
    Same<operations['get-a-thing'], GetAThing>,
    Same<operations['makeThing'], MakeThing>,
    Same<keyof operations, 'get-a-thing' | 'makeThing'>,
    Same<keyof paths, '/things/{id}' | '/things'>,
    Same<paths['/things/{id}'], {
      parameters: NoParameters;
      get: operations['get-a-thing'];
      put?: never; post?: never; delete?: never; options?: never;
      head?: never; patch?: never; trace?: never;
    }>,
    Same<paths['/things'], {
      parameters: NoParameters;
      post: operations['makeThing'];
      patch: ChangeThings;
      get?: never; put?: never; delete?: never; options?: never;
      head?: never; trace?: never;
    }>,
    Same<keyof operations['get-a-thing']['responses'], 200 | 302 | 404 | '5XX'>,
    Same<webhooks, Record<string, never>>,
    Same<$defs, Record<string, never>>,
  ] = [true, true, true, true, true, true, true, true, true, true, true, true];
  void rows;
`;

const CLIENT = `
  const got = await client.GET('/things/{id}', {
    params: { path: { id: 'x' }, header: { 'X-Trace': 't' } },
  });
  const data: Same<NonNullable<typeof got.data>, components['schemas']['a.Thing']> = true;
  const error: Same<NonNullable<typeof got.error>, components['schemas']['Problem']> = true;
  const made = await client.POST('/things', { body: { id: 'a' } });
  const other: Same<NonNullable<typeof made.error>, components['schemas']['Problem']> = true;
  await client.PATCH('/things');
  void [data, error, other];
`;

const MISUSES = [
  ['a path the document does not hold', "await client.GET('/nothing');"],
  ['a method the path does not hold', "await client.DELETE('/things');"],
  ['a required body left out', "await client.POST('/things');"],
  ['a wrong body', "await client.POST('/things', { body: { id: 1 } });"],
  [
    'a required parameter left out',
    "await client.GET('/things/{id}', { params: { header: { 'X-Trace': 't' } } });",
  ],
  [
    'a wrong parameter',
    "await client.GET('/things/{id}', { params: { path: { id: 'z' }, header: { 'X-Trace': 't' } } });",
  ],
] as const;

describe.each([
  ['with exactOptionalPropertyTypes', true],
  ['without exactOptionalPropertyTypes', false],
])('the module of types, %s', (_mode, exact) => {
  it('says what the rows of Appendix B.4 say, and no more', () => {
    expect(faultsIn(root())).toEqual([]);
    expect(objections(given(writeTypesModule(root())), ROWS, exact)).toEqual([]);
  });

  it('gives a client the body of each response, and the bodies it must send', () => {
    expect(objections(given(writeTypesModule(root())), CLIENT, exact)).toEqual([]);
  });

  it.each(MISUSES)('refuses a client %s', (_what, program) => {
    expect(objections(given(writeTypesModule(root())), program, exact)).toHaveLength(1);
  });

  it('gives a client nothing where statuses are text', () => {
    const broken = textStatuses(given(writeTypesModule(root())));

    const program = `
      const got = await client.GET('/things/{id}', {
        params: { path: { id: 'x' }, header: { 'X-Trace': 't' } },
      });
      const nothing: Same<NonNullable<typeof got.data>, never> = true;
      void nothing;
    `;

    expect(objections(broken, program, exact)).toEqual([]);
    expect(objections(broken, CLIENT, exact)).not.toEqual([]);
  });
});

const OPERATION = 'getSubjectsGetSubjectKeyStages';
const OAK = join(
  import.meta.dirname,
  '../../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
);

const OAK_IMPORTS = `
import type * as z from 'zod';
import type * as schemas from './schemas';
`;

const OAK_PROGRAM = `
  type At<S extends keyof Zod> = Zod[S];
  type Zod = (typeof schemas.operations)['${OPERATION}']['responses'];
  const got = await client.GET('/subjects/{subject}/key-stages', {
    params: { path: { subject: 'maths' } },
  });
  const all: [
    Same<NonNullable<typeof got.data>, z.output<At<'200'>['application/json']>>,
    Same<NonNullable<typeof got.data>, { keyStageTitle: string; keyStageSlug: string }[]>,
    Same<
      operations['${OPERATION}']['responses'][400]['content']['application/json'],
      z.output<At<'400'>['application/json']>
    >,
    Same<
      operations['${OPERATION}']['parameters']['path']['subject'],
      z.output<(typeof schemas.operations)['${OPERATION}']['parameters']['path']['subject']>
    >,
    Same<keyof operations['${OPERATION}']['responses'], 200 | 400 | 401 | 404>,
  ] = [true, true, true, true, true];
  void all;
`;

describe(`${OPERATION}, from Oak's document to a client`, () => {
  it.each([true, false])('is typed as its Zod schemas are (exact: %s)', (exact) => {
    const document = given(readText(readFileSync(OAK, 'utf8'), 'json'));
    const read = given(readOperation(document, OPERATION, (node) => readSchema(node, document)));
    const types = given(writeTypesModule(read));
    const beside = { 'schemas.ts': given(writeZodModule(read)) };

    expect(objections(types, OAK_PROGRAM, exact, beside, OAK_IMPORTS)).toEqual([]);
  });
});

//#region what is refused

function refusals(definitions: Partial<Definitions>, api: Partial<Api> = {}) {
  const written = writeTypesModule(root(definitions, api));
  const none: readonly WriterRefusal[] = [];
  return written.ok ? none : written.error;
}

/** The document with one definition in place of the one it has under that name. */
function instead<K extends Kind>(
  kind: K,
  name: string,
  change: (is: Is<K>) => Is<K>,
): Partial<Definitions> {
  const all: readonly Defined<K>[] = partsOf<K>(DEFINITIONS[kind]);
  const changed = all.map((one) =>
    one.id.place.some((step) => step.step === 'data' && step.path.includes(name))
      ? { ...one, is: change(one.is) }
      : one,
  );
  return { [kind]: changed };
}

const BY_MEDIA: Carried = {
  by: 'media',
  range: range('application', 'json'),
  media: useOf('media', inPlace('thing')),
};

const UNBUILT: readonly (readonly [string, Partial<Definitions>, Partial<Api>?])[] = [
  ['webhooks', {}, { webhooks: new Map([['w', useOf('path-item', inPlace('things'))]]) }],
  ['a schema with no name', { shape: [...DEFINITIONS.shape, held(inPlace('nameless'), STRING)] }],
  [
    'an operation under another method',
    instead('path-item', 'things', (is) => ({
      ...is,
      operations: is.operations.map((one) =>
        one.method.method === 'patch' ? { ...one, method: { method: 'query' } } : one,
      ),
    })),
  ],
  [
    'parameters of a path with no operation',
    instead('path-item', 'one thing', (is) => ({ ...is, operations: [] })),
  ],
  [
    'an operation with no responses',
    instead('operation', 'change things', (is) => ({ ...is, responses: [] })),
  ],
  [
    'an operation that states no responses',
    instead(
      'operation',
      'change things',
      ({ tags, parameters: own, callbacks, responsesExtensions, deprecated, extensions }) => ({
        tags,
        parameters: own,
        callbacks,
        responsesExtensions,
        deprecated,
        extensions,
      }),
    ),
  ],
  [
    'callbacks',
    instead('operation', 'change things', (is) => ({
      ...is,
      callbacks: new Map([['c', useOf('callback', inPlace('c'))]]),
    })),
  ],
  [
    'two operations of one name',
    instead('operation', 'change things', (is) => ({ ...is, name: 'makeThing' })),
  ],
  [
    'two responses for one status',
    instead('operation', 'change things', (is) => ({
      ...is,
      responses: [...(is.responses ?? []), ...(is.responses ?? [])],
    })),
  ],
  [
    'the whole query as one value',
    instead('parameter', 'verbose', (is) => ({ ...is, location: 'whole-query' })),
  ],
  [
    'a parameter carried by a media type',
    instead('parameter', 'verbose', (is) => ({ ...is, carried: BY_MEDIA })),
  ],
  [
    'a header carried by a media type',
    instead('header', 'rate', (is) => ({ ...is, carried: BY_MEDIA })),
  ],
  ['a body with no content', instead('body', 'needed', (is) => ({ ...is, content: [] }))],
  ['content that is a sequence', instead('media', 'problem', (is) => ({ ...is, each: STRING }))],
  [
    'a response named among the components, though nothing uses it',
    {
      response: [
        ...DEFINITIONS.response,
        held(at({ step: 'part', kind: 'response', name: 'Unused' }), response()),
      ],
    },
  ],
  [
    'a response named among the components',
    {
      response: [
        ...DEFINITIONS.response,
        held(at({ step: 'part', kind: 'response', name: 'Done' }), response()),
      ],
      ...instead('operation', 'change things', (is) => ({
        ...is,
        responses: [
          {
            on: on(204),
            response: useOf('response', at({ step: 'part', kind: 'response', name: 'Done' })),
          },
        ],
      })),
    },
  ],
];

describe('a schema that holds itself', () => {
  it('is typed where an object stands between', () => {
    const types = given(
      writeTypesModule(
        root({ shape: [held<'shape'>(THING, closed({ next: ref(THING) }, [])), PROBLEM_HELD] }),
      ),
    );
    const program = `
      type Is = { next?: components['schemas']['a.Thing'] };
      const same: Same<components['schemas']['a.Thing'], Is> = true;
      void same;
    `;

    expect(objections(types, program, true)).toEqual([]);
  });

  it('is refused where none does, however long the way round, for no module of it compiles', () => {
    const list = held<'shape'>(THING, array({ after: ref(PROBLEM) }));
    const back = held<'shape'>(PROBLEM, ref(THING));

    expect(refusals({ shape: [list, back] })).toMatchObject([
      { kind: 'NOT-YET-BUILT', at: { definition: THING } },
      { kind: 'NOT-YET-BUILT', at: { definition: PROBLEM } },
    ]);
  });
});

describe('what the module of types has no row for', () => {
  it.each(UNBUILT.map(([what, definitions, api = {}]) => [what, definitions, api] as const))(
    'is refused, and never left out: %s',
    (_what, definitions, api) => {
      expect(refusals(definitions, api).map(({ kind }) => kind)).toEqual(['NOT-YET-BUILT']);
    },
  );

  it('is refused once, where it stands, with every other refusal', () => {
    const problem = held<'shape'>(PROBLEM, closed({ message: { kind: 'every' } }, ['message']));
    const shape = DEFINITIONS.shape.map((one) => (one.id === PROBLEM ? problem : one));

    expect(
      refusals({ ...instead('body', 'needed', (is) => ({ ...is, content: [] })), shape }),
    ).toMatchObject([
      { at: { definition: inPlace('needed'), steps: [] } },
      { at: { definition: PROBLEM, steps: [{ step: 'field', name: 'message' }] } },
    ]);
  });
});

//#endregion
