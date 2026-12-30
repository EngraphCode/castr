import { describe, expect, expectTypeOf, it } from 'vitest';

import type { JsonValue } from '../../../refusals/judge.js';
import { STRING, at, model, named } from '../../build.js';
import { canonical } from '../../canonical.js';
import { asStated } from '../../evaluate.js';
import type { Bare, Constant, Shape } from '../../model.js';
import { faultsIn, partsOf } from '../../root.js';
import type { Defined, Root } from '../../root.js';
import { readDocument } from '../../slice/read/boundary.js';
import { readSchema } from '../../slice/read/schema.js';
import { readText } from '../../slice/read/source.js';
import { writeDocument } from '../../slice/write/openapi/document.js';
import { schemasOf } from '../../slice/write/openapi/schema.js';
import { writeTypesModule } from '../../slice/write/types/module.js';
import { writeZodModule } from '../../slice/write/zod/module.js';
import { saying } from '../../shapes.js';
import { owedIn } from '../kinds.js';

import { EXTENSIONS_AND_EXAMPLES } from './extensions-and-examples.js';

describe('P8a: extensions and examples', () => {
  it('owes nothing', () => {
    expect(owedIn(EXTENSIONS_AND_EXAMPLES)).toEqual([]);
  });
});

type Extensions = ReadonlyMap<string, Constant>;
type Api = Extract<Root['entry'], { readonly entry: 'api' }>['api'];
type Example = Defined<'example'>['is']['value'];

const text = (value: string): Constant => ({ kind: 'string', value });

/** `info` of ReadMe's own description of its API holds this. */
const DEPLOY: Extensions = new Map([['x-readme-deploy', text('5.427.1')]]);

const SCHEMA = { type: 'string' };

const DOCUMENT_TEXT: JsonValue = {
  openapi: '3.1.0',
  info: { title: 'ReadMe API', version: '2.0.0' },
  externalDocs: { url: 'https://docs.readme.com' },
  servers: [{ url: 'https://{region}.readme.com', variables: { region: { default: 'api' } } }],
  paths: {
    '/users/{id}': {
      get: {
        operationId: 'getUser',
        parameters: [{ name: 'id', in: 'path', required: true, schema: SCHEMA }],
        responses: {
          '200': {
            description: 'OK',
            headers: { 'X-Count': { schema: SCHEMA } },
            content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
          },
        },
      },
    },
  },
  components: { schemas: { User: SCHEMA } },
};

function readRoot(): { readonly root: Root; readonly api: Api } {
  const source = readText(JSON.stringify(DOCUMENT_TEXT), 'json');
  const root = source.ok
    ? readDocument(source.value, (node) => readSchema(node, source.value))
    : source;
  if (!root.ok || root.value.entry.entry !== 'api') {
    throw new Error(JSON.stringify(root));
  }
  return { root: root.value, api: root.value.entry.api };
}

const { root: READ, api: API } = readRoot();

function withApi(more: Partial<Api>): Root {
  return { ...READ, entry: { entry: 'api', api: { ...API, ...more } } };
}

function withEach<K extends 'operation' | 'parameter' | 'header' | 'media' | 'shape'>(
  kind: K,
  change: (is: Defined<K>['is']) => Defined<K>['is'],
): Root {
  const held: readonly Defined<K>[] = partsOf<K>(READ.definitions[kind]);
  const changed = held.map((one) => ({ ...one, is: change(one.is) }));
  return { ...READ, definitions: { ...READ.definitions, [kind]: changed } };
}

function refusalsOf(root: Root): readonly string[] {
  const written = writeDocument(root, schemasOf(root));
  return written.ok ? [] : written.error.map(({ kind, why }) => `${kind} ${why.because}`);
}

const EXAMPLE: Constant = { kind: 'object', members: new Map([['name', text('John')]]) };

describe('a field no format defines, and an example with no name', () => {
  it('are in no document that states none, which is written back', () => {
    expect(faultsIn(READ)).toEqual([]);
    expect(writeDocument(READ, schemasOf(READ))).toEqual({ ok: true, value: DOCUMENT_TEXT });
  });

  it.each<[string, Root, string]>([
    [
      'beside the title and the version',
      withApi({ informationExtensions: DEPLOY }),
      'informationExtensions',
    ],
    ['on a contact', withApi({ contact: { extensions: DEPLOY } }), 'contact'],
    [
      'on a licence',
      withApi({ licence: { name: 'MIT', held: { as: 'unsaid' }, extensions: DEPLOY } }),
      'licence',
    ],
    ['among the components', withApi({ componentsExtensions: DEPLOY }), 'componentsExtensions'],
    ['among the paths', withApi({ pathsExtensions: DEPLOY }), 'pathsExtensions'],
    [
      'on external documentation',
      withApi({ more: { url: 'https://docs.readme.com', extensions: DEPLOY } }),
      'extensions',
    ],
    [
      'on a variable of a server',
      withApi({
        servers: API.servers.map((server) => ({
          ...server,
          variables: new Map([['region', { default: 'api', extensions: DEPLOY }]]),
        })),
      }),
      'extensions',
    ],
    [
      'among the responses',
      withEach('operation', (is) => ({ ...is, responsesExtensions: DEPLOY })),
      'responsesExtensions',
    ],
    [
      'an example of a parameter',
      withEach('parameter', (is) => ({ ...is, example: EXAMPLE })),
      'example',
    ],
    [
      'an example of a header',
      withEach('header', (is) => ({ ...is, example: EXAMPLE })),
      'example',
    ],
    ['an example of content', withEach('media', (is) => ({ ...is, example: EXAMPLE })), 'example'],
  ])('is refused where it stands, and never lost: %s', (_where, root, why) => {
    expect(faultsIn(root)).toEqual([]);
    expect(refusalsOf(root)).toEqual([`NOT-YET-BUILT ${why}`]);
  });

  it('stands on each flow of a scheme, and among them', () => {
    const flow = { scopes: new Map(), extensions: DEPLOY };
    const scheme: Defined<'scheme'>['is'] = {
      deprecated: false,
      by: {
        scheme: 'oauth2',
        flowsExtensions: DEPLOY,
        implicit: { ...flow, authorise: 'https://a.example' },
        password: { ...flow, token: 'https://a.example' },
        clientCredentials: { ...flow, token: 'https://a.example' },
        authorisationCode: {
          ...flow,
          authorise: 'https://a.example',
          token: 'https://a.example',
        },
        deviceAuthorisation: { ...flow, device: 'https://a.example', token: 'https://a.example' },
      },
      extensions: new Map(),
    };
    const id = at({ step: 'part', kind: 'scheme', name: 'oauth' });
    const root = {
      ...READ,
      definitions: { ...READ.definitions, scheme: [{ id, aliases: [], is: scheme }] },
    };

    expect(faultsIn(root)).toEqual([]);
    expect(refusalsOf(root)).not.toEqual([]);
  });

  it('is a fault where the paths or the responses it stands among are not stated', () => {
    const { paths: _paths, ...pathless } = API;
    const none: Root = {
      ...READ,
      entry: { entry: 'api', api: { ...pathless, pathsExtensions: DEPLOY } },
    };
    const silent = withEach('operation', (is) => {
      const { responses: _responses, ...own } = is;
      return { ...own, responsesExtensions: DEPLOY };
    });

    expect(faultsIn(none)).toContainEqual({ fault: 'fields of no paths' });
    expect(faultsIn(silent).map(({ fault }) => fault)).toEqual(['fields of no responses']);
  });

  it('is a fault where an example with no name stands beside named ones', () => {
    const root = withEach('media', (is) => ({
      ...is,
      example: EXAMPLE,
      examples: new Map([
        [
          'basic',
          {
            edge: {
              kind: 'example',
              target: { state: 'undeclared', called: { by: 'name', name: 'basic' } },
            },
          },
        ],
      ]),
    }));

    expect(faultsIn(root).map(({ fault }) => fault)).toEqual(['an example beside named ones']);
  });
});

/** Every form OpenAPI 3.2 allows an example, each with the fields it has and no others. */
describe('the value of a named example', () => {
  const FORMS: { readonly [G in Example['given']]: Extract<Example, { readonly given: G }> } = {
    data: { given: 'data', data: EXAMPLE },
    serialised: { given: 'serialised', text: 'name=John' },
    elsewhere: { given: 'elsewhere', url: 'https://a.example/john.json' },
    'data and serialised': { given: 'data and serialised', data: EXAMPLE, text: 'name=John' },
    'data and elsewhere': {
      given: 'data and elsewhere',
      data: EXAMPLE,
      url: 'https://a.example/john.json',
    },
    nothing: { given: 'nothing' },
    unsaid: { given: 'unsaid', value: EXAMPLE },
  };

  it('is one of seven forms', () => {
    expect(Object.keys(FORMS)).toHaveLength(7);
    expectTypeOf<Extract<Example, { text: string; url: string }>>().toEqualTypeOf<never>();
  });
});

/** `EnumWithExtensions` of hey-api's `full.yaml`, with one of its two fields. */
describe('a keyword of a schema that no format defines', () => {
  const code = (coefficient: bigint): Constant => ({
    kind: 'number',
    value: { coefficient, exponent: 2n },
  });
  const BARE: Bare = { kind: 'values', values: [code(2n), code(4n), code(5n)] };
  const NAMES: Extensions = new Map([
    [
      'x-enum-varnames',
      {
        kind: 'array',
        items: ['CUSTOM_SUCCESS', 'CUSTOM_WARNING', 'CUSTOM_ERROR'].map((name) => text(name)),
      },
    ],
  ]);
  const ENUM: Shape = { kind: 'said', said: { extensions: NAMES }, of: BARE };

  it.each([200, 400, 404, '200'])('changes nothing a schema accepts: %s', (value) => {
    const given = { present: true, value } as const;

    expect(asStated(model(ENUM), given).accepted).toBe(asStated(model(BARE), given).accepted);
    expect(asStated(model(ENUM), given).accepted).toBe(value === 200 || value === 400);
  });

  it('has one form: none is not an empty list, and what is said twice is said once', () => {
    const foo: Extensions = new Map([['foo', text('bar')]]);
    const both: Shape = {
      kind: 'said',
      said: { extensions: new Map([...NAMES, ...foo]) },
      of: BARE,
    };

    expect(canonical(ENUM)).toEqual(ENUM);
    expect(canonical({ kind: 'said', said: { extensions: new Map() }, of: BARE })).toEqual(BARE);
    expect(saying({ extensions: foo }, ENUM)).toEqual(both);
  });

  it('is refused by each writer that would lose it, and is no part of a type', () => {
    const root = withEach('shape', () => ({
      kind: 'said',
      said: { extensions: NAMES },
      of: STRING,
    }));
    const refused = {
      ok: false,
      error: [
        {
          kind: 'NOT-YET-BUILT',
          why: { because: 'extensions' },
          at: { definition: at(named('User')) },
        },
      ],
    };

    expect(writeDocument(root, schemasOf(root))).toMatchObject(refused);
    expect(writeZodModule(root)).toMatchObject({ ok: false });
    expect(writeTypesModule(root)).toEqual(writeTypesModule(READ));
  });
});
