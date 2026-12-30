/**
 * The definition of each endpoint, for one small document written by hand: every fact, as a
 * value and as the module printed from it.
 */

import { rmSync } from 'node:fs';
import { join } from 'node:path';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  createProgram,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
} from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Api } from '../../../boundary.js';
import { constantOf } from '../../../exact.js';
import { partsOf } from '../../../root.js';
import type { Defined, Filed, Kind, Root } from '../../../root.js';
import { readDocument } from '../../read/boundary.js';
import { readSchema } from '../../read/schema.js';
import { readText } from '../../read/source.js';
import type { Result } from '../../result.js';
import { folderOf, loadFrom } from '../zod/by-hand.js';

import { endpointsOf, writeEndpointsModule } from './module.js';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

type Servers = Api['servers'];

const TEXT = { type: 'string' };
const JSON_TEXT = { 'application/json': { schema: TEXT } };
const DOCUMENT = {
  openapi: '3.1.0',
  info: { title: 'A small API', version: '1' },
  security: [{ basic: [] }],
  paths: {
    '/things/{thing}.json': {
      parameters: [
        { name: 'thing', in: 'path', required: true, description: 'Which', schema: TEXT },
        { name: 'page', in: 'query', schema: TEXT },
      ],
      get: {
        operationId: 'one thing',
        summary: 'One thing',
        description: 'Gives a thing.',
        tags: ['things', 'undeclared'],
        parameters: [{ name: 'page', in: 'query', required: true, schema: TEXT }],
        security: [{ basic: [], bearer: ['read'] }, {}],
        responses: {
          200: { description: 'Found', content: JSON_TEXT },
          302: {
            description: 'Elsewhere',
            headers: { Location: { description: 'Where', schema: TEXT } },
          },
          '4XX': { description: 'Not found', content: JSON_TEXT },
          default: { description: 'Otherwise' },
        },
      },
      post: {
        requestBody: { required: true, description: 'A new one', content: JSON_TEXT },
        responses: { 204: { description: 'Done' } },
      },
    },
  },
  tags: [{ name: 'things', description: 'Of things' }],
  components: {
    securitySchemes: {
      basic: { type: 'http', scheme: 'basic' },
      bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Ask us' },
    },
  },
};

const SIMPLE = { style: 'simple', explode: false, reserved: false };
const FORM = { style: 'form', explode: true, reserved: false };
const PATH = '/things/{thing}.json';
const thing = (method: string) => ({
  name: 'thing',
  in: 'path',
  required: true,
  description: 'Which',
  deprecated: false,
  ...SIMPLE,
  schema: ['parameters', PATH, method, 'path', 'thing'],
});
const page = (method: string, own: boolean) => ({
  name: 'page',
  in: 'query',
  required: own,
  deprecated: false,
  ...FORM,
  schema: ['parameters', PATH, method, 'query', 'page'],
});
const jsonOf = (status: string) => [
  {
    mediaType: 'application/json',
    schema: ['responses', PATH, 'get', status, 'application/json'],
  },
];
const BASIC = {
  scheme: 'basic',
  asks: [],
  kind: { by: 'http', name: 'basic' },
  deprecated: false,
};
const AT = {
  path: PATH,
  parts: [
    { part: 'text', text: '/things/' },
    { part: 'variable', name: 'thing' },
    { part: 'text', text: '.json' },
  ],
};
const ANYWHERE = [{ address: '/', parts: [{ part: 'text', text: '/' }], variables: [] }];
const EXPECTED = [
  {
    ...AT,
    method: 'get',
    name: 'one thing',
    summary: 'One thing',
    description: 'Gives a thing.',
    tags: ['things', 'undeclared'],
    deprecated: false,
    parameters: [page('get', true), thing('get')],
    responses: [
      { status: '200', description: 'Found', content: jsonOf('200'), headers: [] },
      {
        status: '302',
        description: 'Elsewhere',
        content: [],
        headers: [
          {
            name: 'Location',
            required: false,
            description: 'Where',
            deprecated: false,
            ...SIMPLE,
            schema: ['headers', PATH, 'get', '302', 'Location'],
          },
        ],
      },
      { status: '4XX', description: 'Not found', content: jsonOf('4XX'), headers: [] },
      { status: 'default', description: 'Otherwise', content: [], headers: [] },
    ],
    security: [
      [
        BASIC,
        {
          scheme: 'bearer',
          asks: ['read'],
          kind: { by: 'http', name: 'bearer', bearerFormat: 'JWT' },
          description: 'Ask us',
          deprecated: false,
        },
      ],
      [],
    ],
    servers: ANYWHERE,
  },
  {
    ...AT,
    method: 'post',
    tags: [],
    deprecated: false,
    parameters: [thing('post'), page('post', false)],
    body: {
      required: true,
      description: 'A new one',
      content: [
        {
          mediaType: 'application/json',
          schema: ['bodies', PATH, 'post', 'application/json'],
        },
      ],
    },
    responses: [{ status: '204', description: 'Done', content: [], headers: [] }],
    security: [[BASIC]],
    servers: ANYWHERE,
  },
];

const CHECK = `
import { endpoints } from './endpoints';
const [one, other] = endpoints;
export const method: 'get' = one.method;
export const path: '/things/{thing}.json' = other.path;
export const status: '302' = one.responses[1].status;
export const needed: true = other.body.required;
export const words: 'Which' = other.parameters[0].description;
export const kind: 'bearer' = one.security[0][1].kind.name;
`;
const WRONG = `
import { endpoints } from './endpoints';
export const method: 'put' = endpoints[0].method;
`;

function objections(folder: string, name: string): readonly string[] {
  const program = createProgram([join(folder, name)], {
    strict: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    types: [],
  });
  return getPreEmitDiagnostics(program).map(({ messageText }) =>
    flattenDiagnosticMessageText(messageText, ' '),
  );
}

describe('the definitions of endpoints', () => {
  const source = given(readText(JSON.stringify(DOCUMENT), 'json'));
  const root = given(readDocument(source, (node) => readSchema(node, source)));
  let folder = '';

  beforeAll(() => {
    const text = given(writeEndpointsModule(root));
    folder = folderOf({ 'endpoints.ts': text, 'check.ts': CHECK, 'wrong.ts': WRONG });
  });

  afterAll(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  it('hold every fact of a call', () => {
    expect(given(endpointsOf(root))).toEqual(EXPECTED);
  });

  it('are the same data in the module, which types each fact as itself', async () => {
    expect(await loadFrom(folder, 'endpoints.ts')).toHaveProperty('endpoints', EXPECTED);
    expect(objections(folder, 'check.ts')).toEqual([]);
    expect(objections(folder, 'wrong.ts')).toHaveLength(1);
  });

  function refusals(change: Partial<Root['definitions']>): ReadonlySet<string> {
    const result = endpointsOf({ ...root, definitions: { ...root.definitions, ...change } });
    return new Set(result.ok ? [] : result.error.map(({ why }) => `${why.of}: ${why.because}`));
  }

  it('refuse what would change a call and is not built', () => {
    const { operation, parameter } = root.definitions;
    const servers = operation.map((one) => ({ ...one, is: { ...one.is, servers: [] } }));
    const empty = partsOf(parameter).map((one) => ({
      ...one,
      is: { ...one.is, mayBeEmpty: true },
    }));

    expect(refusals({ operation: servers })).toEqual(new Set(['servers: a list of none']));
    expect(refusals({ parameter: empty })).toEqual(new Set(['parameter: mayBeEmpty']));
    expect(refusals({ scheme: [] })).toEqual(
      new Set(['references: the document does not hold the target']),
    );
  });

  it('refuse what is said of an operation and has no place in them', () => {
    const { definitions } = root;
    const said = <K extends Kind>(kind: K, is: Partial<Defined<K>['is']>) => {
      const all = partsOf<K>(definitions[kind]);
      return refusals({ [kind]: all.map((one) => ({ ...one, is: { ...one.is, ...is } })) });
    };

    expect(said('path-item', { summary: 'Things' })).toEqual(new Set(['path-item: summary']));
    expect(said('parameter', { example: constantOf(true) })).toEqual(
      new Set(['parameter: example']),
    );
    expect(said('media', { example: constantOf(true) })).toEqual(new Set(['media: example']));
    expect(said('response', { summary: 'Found' })).toEqual(new Set(['response: summary']));
    expect(
      refusals({
        media: definitions.media.map((one) => {
          const { whole: _whole, ...is } = one.is;
          return { ...one, is };
        }),
      }),
    ).toEqual(new Set(['content: no one schema for the whole of it']));
  });

  it('leave out a field no format defines, wherever one is stated, and refuse nothing for it', () => {
    const extensions = new Map([['x-cost', constantOf(true)]]);
    const extended = <K extends Exclude<Kind, 'shape'>>(kind: K): readonly Filed<K>[] =>
      partsOf<K>(root.definitions[kind]).map((one) => ({
        ...one,
        is: { ...one.is, extensions },
      }));
    const operation = extended('operation').map((one) => ({
      ...one,
      is: { ...one.is, responsesExtensions: extensions },
    }));
    const definitions = {
      ...root.definitions,
      'path-item': extended('path-item'),
      operation,
      parameter: extended('parameter'),
      header: extended('header'),
      body: extended('body'),
      media: extended('media'),
      response: extended('response'),
      scheme: extended('scheme'),
      tag: extended('tag'),
    };

    expect(given(endpointsOf({ ...root, definitions }))).toEqual(EXPECTED);
  });

  it('say what is said of a server and of each variable of its address', () => {
    const servers: Servers = [
      {
        address: [
          { part: 'text', text: 'https://' },
          { part: 'variable', name: 'region' },
          { part: 'text', text: '.example' },
        ],
        description: 'The nearest',
        variables: new Map([
          ['region', { default: 'eu', description: 'Where you are', extensions: new Map() }],
        ]),
        extensions: new Map(),
      },
    ];
    const operation = root.definitions.operation.map((one) => ({
      ...one,
      is: { ...one.is, servers },
    }));
    const changed = { ...root, definitions: { ...root.definitions, operation } };

    expect(given(endpointsOf(changed))[0]?.servers).toMatchObject([
      {
        address: 'https://{region}.example',
        description: 'The nearest',
        variables: [{ name: 'region', default: 'eu', description: 'Where you are' }],
      },
    ]);
  });

  it('refuse a tag that is referred to, and not named', () => {
    const called = { by: 'reference', reference: 'next.json' } as const;
    const tags = [{ kind: 'tag', target: { state: 'undeclared', called } }] as const;
    const operation = root.definitions.operation.map((one) => ({
      ...one,
      is: { ...one.is, tags },
    }));

    expect(refusals({ operation })).toEqual(
      new Set(['references: the document does not hold the target']),
    );
  });

  it.each<[Defined<'scheme'>['is']['by'], object]>([
    [
      { scheme: 'key', name: 'X-Key', location: 'header' },
      { by: 'key', in: 'header', name: 'X-Key' },
    ],
    [{ scheme: 'mutual-tls' }, { by: 'mutual-tls' }],
    [
      { scheme: 'open-id', discovery: 'https://a.example/who' },
      { by: 'open-id', discovery: 'https://a.example/who' },
    ],
  ])('say what kind a scheme is: %j', (by, kind) => {
    const scheme = partsOf<'scheme'>(root.definitions.scheme).map((one) => ({
      ...one,
      is: { ...one.is, by },
    }));
    const changed = { ...root, definitions: { ...root.definitions, scheme } };

    expect(given(endpointsOf(changed))[1]?.security).toEqual([[{ ...BASIC, kind }]]);
  });

  it('refuse the flows of OAuth 2, which they do not say yet', () => {
    const by = { scheme: 'oauth2', flowsExtensions: new Map<string, never>() } as const;
    const scheme = partsOf<'scheme'>(root.definitions.scheme).map((one) => ({
      ...one,
      is: { ...one.is, by },
    }));

    expect(refusals({ scheme })).toEqual(new Set(['security: the flows of OAuth 2']));
  });

  it('say the words given where a part is used, in place of its own', () => {
    const operation = root.definitions.operation.map((one) => ({
      ...one,
      is: {
        ...one.is,
        parameters: one.is.parameters.map((use) => ({ ...use, instead: { description: 'Here' } })),
      },
    }));
    const [one] = given(endpointsOf({ ...root, definitions: { ...root.definitions, operation } }));

    expect(one?.parameters.map(({ description }) => description)).toEqual(['Here', 'Which']);
  });
});
