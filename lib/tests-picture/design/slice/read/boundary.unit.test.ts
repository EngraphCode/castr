/**
 * An API's boundaries read into the root, with a stub in place of the reader of schemas: what
 * is held of it, and that nothing the reader does not know is passed over.
 */

import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { describe, expect, it } from 'vitest';

import { STRING, at, named } from '../../build.js';
import { address, method, on, range } from '../../build-boundary.js';
import type { Shape, Step } from '../../model.js';
import { definitionAt, faultsIn, partAt, partsOf } from '../../root.js';
import type { Defined, Kind, Root, RootOperation, UseOf } from '../../root.js';

import { printMediaType } from '../grammar/media-type.js';
import { printTemplate } from '../grammar/path-template.js';

import { readDocument, readOperation } from './boundary.js';
import type { ReadShape } from './keywords.js';
import { nodeAt } from './pointer.js';
import { notYetBuilt, readText } from './source.js';
import type { Steps } from '../../types/place.js';
import type { Read, Rejection, SourceNode, Words } from './source.js';

const NAME = 'getSubjectsGetSubjectKeyStages';
const PATH = '/subjects/{subject}/key-stages';
const ERRORS = ['error.BAD_REQUEST', 'error.UNAUTHORIZED', 'error.NOT_FOUND'];
const SUBJECT_PARAMETER = {
  in: 'path',
  name: 'subject',
  schema: { type: 'string' },
  required: true,
  description: 'Subject slug',
};

function failed(name: string, description: string): object {
  const $ref = `#/components/schemas/error.${name}`;
  return { description, content: { 'application/json': { schema: { $ref } } } };
}

/** Oak's operation, in Oak's form, with its words and its schemas cut short. */
const OPERATION = {
  operationId: NAME,
  summary: 'Key stages for a subject',
  description: 'The key stages where this subject is available.',
  tags: ['lists'],
  security: [{ bearerAuth: [] }],
  parameters: [SUBJECT_PARAMETER],
  responses: {
    '200': {
      description: 'Successful response',
      content: { 'application/json': { schema: { type: 'array' } } },
    },
    '400': failed('BAD_REQUEST', 'Bad request'),
    '401': failed('UNAUTHORIZED', 'No token'),
    '404': failed('NOT_FOUND', 'Not found'),
  },
};
const DOCUMENT = {
  openapi: '3.1.0',
  info: { title: 'Oak Curriculum API', description: 'About it', version: '1.1.1' },
  servers: [{ url: 'https://open-api.thenational.academy/api/v1' }],
  tags: [{ name: 'internal' }, { name: 'lists' }],
  externalDocs: { url: '/docs' },
  components: {
    schemas: Object.fromEntries(ERRORS.map((name) => [name, { type: 'object' }])),
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
  },
};

function described(operation: object = {}, document: object = {}, item: object = {}): object {
  const get = { ...OPERATION, ...operation };
  return { ...DOCUMENT, paths: { [PATH]: { get, ...item } }, ...document };
}

function schemeOf(scheme: object): object {
  return { components: { ...DOCUMENT.components, securitySchemes: { bearerAuth: scheme } } };
}

function errorNamed(name: string): Shape {
  return { kind: 'reference', edge: { target: { state: 'resolved', to: at(named(name)) } } };
}

/** Stands for the reader of schemas: a reference is an edge, and all else is a string. */
function stub(node: SourceNode): ReturnType<ReadShape> {
  const reference = nodeAt(node, ['$ref']);
  if (reference?.kind !== 'string') {
    return { ok: true, value: STRING, places: [] };
  }
  const name = ERRORS.find((one) => reference.value === `#/components/schemas/${one}`);
  return { ok: true, value: errorNamed(name ?? 'nowhere'), places: [] };
}

function read(document: object, readShape = stub): Read<Root> {
  return readTextOf(JSON.stringify(document), readShape);
}

function sourceOf(text: string): SourceNode {
  const source = readText(text, 'json');
  if (!source.ok) {
    throw new Error('the test’s own document is not well formed');
  }
  return source.value;
}

function readTextOf(text: string, readShape = stub): Read<Root> {
  return readOperation(sourceOf(text), NAME, readShape);
}

function given(result: Read<Root>): Root {
  if (!result.ok) {
    throw new Error(JSON.stringify(result.error));
  }
  return result.value;
}

function rootOf(document: object): Root {
  return given(read(document));
}

/** Each refusal as its kind, or its case where it is not read, where it is, and why. */
function refusals(document: object, readIt = read): readonly (readonly [string, Steps, Words])[] {
  const result = readIt(document);
  if (result.ok) {
    throw new Error('read, where a refusal was expected');
  }
  return result.error.map((one: Rejection) => [
    one.kind === 'NOT-READ' ? one.why.of : one.kind,
    one.at.steps,
    one.why.because,
  ]);
}

const JSON_MEDIA = range('application', 'json');
const AT_PATH: Step = {
  step: 'path',
  path: address('/subjects/', { variable: 'subject' }, '/key-stages'),
};
const AT_OPERATION: readonly Step[] = [AT_PATH, { step: 'method', method: method('get') }];
const IN_OPERATION: Steps = ['paths', PATH, 'get'];

describe('one operation is read', () => {
  const root = rootOf(described());
  const operation = definitionAt(root, 'operation', at(...AT_OPERATION))?.is;

  it('at its address, with the address as its text gives it, by its method', () => {
    const [path] = (root.entry.entry === 'api' ? root.entry.api.paths : undefined) ?? [];
    const item = definitionAt(root, 'path-item', at(AT_PATH))?.is;

    expect(printTemplate(path?.path ?? [])).toBe(PATH);
    expect(path?.path).toEqual(address('/subjects/', { variable: 'subject' }, '/key-stages'));
    expect(item?.operations.map((one) => one.method)).toEqual([{ method: 'get' }]);
  });

  it('with its identity, its words, its tag and its security', () => {
    expect(operation).toMatchObject({
      name: NAME,
      summary: OPERATION.summary,
      description: OPERATION.description,
      deprecated: false,
    });
    expect(operation?.tags.map((one) => one.target)).toEqual([
      { state: 'resolved', to: at({ step: 'part', kind: 'tag', name: 'lists' }) },
    ]);
    const to = at({ step: 'part', kind: 'scheme', name: 'bearerAuth' });
    expect(operation?.security).toEqual([
      [{ scheme: { kind: 'scheme', target: { state: 'resolved', to } }, asks: [] }],
    ]);
    expect(partAt(root, 'scheme', to)?.is.by).toEqual({ scheme: 'http', name: 'bearer' });
  });

  it('and one name of a security scheme, whatever the case its source writes it in', () => {
    const { definitions } = rootOf(described({}, schemeOf({ type: 'http', scheme: 'BEARER' })));

    expect(partsOf<'scheme'>(definitions.scheme).map(({ is }) => is.by)).toEqual([
      { scheme: 'http', name: 'bearer' },
    ]);
  });

  it('with its parameter, and the style its place gives one that states none', () => {
    const id = at(...AT_OPERATION, { step: 'parameter', name: 'subject', location: 'path' });

    expect(operation?.parameters).toHaveLength(1);
    expect(partAt(root, 'parameter', id)?.is).toEqual({
      name: 'subject',
      location: 'path',
      description: 'Subject slug',
      required: true,
      deprecated: false,
      mayBeEmpty: false,
      carried: {
        by: 'shape',
        shape: STRING,
        styled: { style: 'simple', explode: false, reserved: false },
      },
      examples: new Map(),
      extensions: new Map(),
    });
    expect(
      root.record.unsaid.flatMap(({ of, fact }) => (of.place.length === 3 ? [fact] : [])),
    ).toEqual(['style', 'explode', 'reserved', 'deprecated', 'may-be-empty']);
  });

  it('with its four statuses, each with its content and that content’s schema', () => {
    expect(operation?.responses?.map((one) => one.on)).toEqual([
      on(200),
      on(400),
      on(401),
      on(404),
    ]);

    const shapes = ([200, 400, 401, 404] as const).map((code) => {
      const place = [...AT_OPERATION, { step: 'response', on: on(code) } as const];
      const response = partAt(root, 'response', at(...place))?.is;
      expect(response?.content.map((one) => [printMediaType(one.range), one.range])).toEqual([
        ['application/json', JSON_MEDIA],
      ]);
      const media = at(...place, { step: 'media', range: JSON_MEDIA });
      return definitionAt(root, 'media', media)?.is.whole;
    });
    expect(shapes).toEqual([STRING, ...ERRORS.map(errorNamed)]);
  });

  it('with what is said of the API', () => {
    expect(root.entry).toMatchObject({
      entry: 'api',
      api: {
        title: 'Oak Curriculum API',
        version: '1.1.1',
        description: 'About it',
        more: { url: '/docs' },
        servers: [{ address: address('https://open-api.thenational.academy/api/v1') }],
        security: [],
      },
    });
    expect(root.definitions.tag.map((one) => one.is.name)).toEqual(['internal', 'lists']);
  });

  it('and what is read holds together', () => {
    expect(faultsIn(root)).toEqual([]);
  });

  it('and is found among others, which are not read', () => {
    const others = { post: { operationId: 'other', requestBody: 7 } };

    expect(rootOf(described({}, {}, others)).definitions.operation).toHaveLength(1);
  });

  it('and where no server is named there is one at /, and the record says it was unsaid', () => {
    const value = rootOf(described({}, { servers: [] }));

    expect(value.entry).toMatchObject({ api: { servers: [{ address: address('/') }] } });
    expect(value.record.unsaid).toContainEqual({ of: at(), fact: 'servers', from: 'the text' });
  });
});

const OAK = readFileSync(
  new URL(
    '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
    import.meta.url,
  ),
  'utf8',
);

/** The document `JSON.parse` gives, typed by what is compared here and read by no reader. */
interface RawDocument {
  readonly paths: Readonly<Record<string, Readonly<Record<string, RawOperation>>>>;
}
interface RawOperation {
  readonly operationId: string;
  readonly tags: readonly string[];
  readonly security: readonly Readonly<Record<string, readonly string[]>>[];
  readonly parameters?: readonly {
    readonly name: string;
    readonly in: string;
    readonly required?: boolean;
  }[];
  readonly requestBody?: { readonly required?: boolean; readonly content: object };
  readonly responses: Readonly<
    Record<string, { readonly headers?: object; readonly content?: object }>
  >;
}

/** What is compared of each operation, said the same way of the document and of the model. */
interface Said {
  readonly path: string;
  readonly method: string;
  readonly name: string | undefined;
  readonly tags: readonly string[];
  readonly security: readonly (readonly (readonly [string, readonly string[]])[])[];
  readonly parameters: readonly (readonly [string, string, boolean])[];
  readonly body: readonly [boolean, readonly string[]] | undefined;
  readonly responses: Readonly<Record<string, readonly [readonly string[], readonly string[]]>>;
}

function statedBy(path: string, method_: string, stated: RawOperation): Said {
  const responses = Object.entries(stated.responses);
  return {
    path,
    method: method_,
    name: stated.operationId,
    tags: stated.tags,
    security: stated.security.map((one) => Object.entries(one)),
    parameters: (stated.parameters ?? []).map((one) => [one.in, one.name, one.required ?? false]),
    body: stated.requestBody && [
      stated.requestBody.required ?? false,
      Object.keys(stated.requestBody.content),
    ],
    responses: Object.fromEntries(
      responses.map(([status, { headers = {}, content = {} }]) => [
        status,
        [Object.keys(headers), Object.keys(content)],
      ]),
    ),
  };
}

function saidByTheDocument({ paths }: RawDocument): readonly Said[] {
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.entries(item).map(([key, stated]) => statedBy(path, key, stated)),
  );
}

function held<K extends Kind>(root: Root, kind: K, { edge }: UseOf<K>): Defined<K>['is'] {
  const { target } = edge;
  const found = target.state === 'resolved' ? partAt(root, kind, target.to) : undefined;
  if (found === undefined) {
    throw new Error(`the root holds no such ${kind}`);
  }
  return found.is;
}

function nameOf(step: Step | undefined): string {
  return step?.step === 'part' ? step.name : 'no name';
}

function nameAt({ target }: UseOf<'scheme' | 'tag'>['edge']): string {
  return nameOf(target.state === 'resolved' ? target.to.place[0] : undefined);
}

function securityHeld({ security = [] }: RootOperation): Said['security'] {
  return security.map((one) => one.map(({ scheme, asks }) => [nameAt(scheme), asks]));
}

function responsesHeld(root: Root, { responses = [] }: RootOperation): Said['responses'] {
  return Object.fromEntries(
    responses.map(({ on: status, response }) => {
      const { headers, content } = held(root, 'response', response);
      return [
        status.status === 'code' ? String(status.code) : status.status,
        [[...headers.keys()], content.map(({ range: held }) => printMediaType(held))],
      ];
    }),
  );
}

function heldAt(root: Root, path: string, method_: string, stated: RootOperation): Said {
  const body = stated.body && held(root, 'body', stated.body);
  return {
    path,
    method: method_,
    name: stated.name,
    tags: stated.tags.map(nameAt),
    security: securityHeld(stated),
    parameters: stated.parameters.map((one) => {
      const { location, name, required } = held(root, 'parameter', one);
      return [location, name, required];
    }),
    body: body && [body.required, body.content.map(({ range: held }) => printMediaType(held))],
    responses: responsesHeld(root, stated),
  };
}

function saidByTheModel(root: Root): readonly Said[] {
  const paths = root.entry.entry === 'api' ? root.entry.api.paths : undefined;
  return (paths ?? []).flatMap(({ path, item }) =>
    held(root, 'path-item', item).operations.map(({ method: at_, operation }) =>
      heldAt(root, printTemplate(path), at_.method, held(root, 'operation', operation)),
    ),
  );
}

describe('every operation of Oak’s document is read', () => {
  const raw: RawDocument = JSON.parse(OAK);
  const stated = saidByTheDocument(raw);
  const root = given(readDocument(sourceOf(OAK), stub));

  it('32 of them, each as the document states it', () => {
    expect(stated).toHaveLength(32);
    expect(root.definitions.operation).toHaveLength(32);
    expect(saidByTheModel(root)).toEqual(stated);
  });

  it('and the document holds together', () => {
    expect(faultsIn(root)).toEqual([]);
  });

  it('with the schemas, the scheme and the tags they share held once', () => {
    expect(root.definitions.shape).toHaveLength(3);
    expect(root.definitions.scheme).toHaveLength(1);
    expect(root.definitions.tag).toHaveLength(9);
  });

  it('with the one body, the one header and the one response that has no content', () => {
    expect(partsOf(root.definitions.body).map((one) => one.is.required)).toEqual([true]);
    expect(partsOf(root.definitions.header).map((one) => [one.id.place.at(-1), one.is])).toEqual([
      [
        { step: 'header', name: 'Location' },
        {
          description: 'Absolute URL of the asset file to download.',
          required: false,
          deprecated: false,
          carried: {
            by: 'shape',
            shape: STRING,
            styled: { style: 'simple', explode: false, reserved: false },
          },
          examples: new Map(),
          extensions: new Map(),
        },
      ],
    ]);
    const empty = partsOf(root.definitions.response).filter((one) => one.is.content.length === 0);
    expect(empty.map((one) => one.id.place.at(-1))).toEqual([{ step: 'response', on: on(302) }]);
  });

  it('with each schema read at its own place, once', () => {
    const read_: string[] = [];
    readDocument(sourceOf(OAK), (node) => {
      read_.push(JSON.stringify(node.place.steps));
      return stub(node);
    });

    // 3 named, 77 of parameters, 124 of responses, 1 of a body and 1 of a header.
    expect(read_).toHaveLength(206);
    expect(new Set(read_).size).toBe(206);
  });
});

describe('a document is read whole', () => {
  const whole = (document: object): Read<Root> =>
    readDocument(sourceOf(JSON.stringify(document)), stub);
  const QUERY = { in: 'query', name: 'limit', schema: {} };

  it('with a path’s own parameters, each held once and used by the path', () => {
    const post = { ...OPERATION, operationId: 'other', parameters: [QUERY] };
    const item = { parameters: [SUBJECT_PARAMETER], post };
    const root = given(whole(described({ parameters: undefined }, {}, item)));
    const path = definitionAt(root, 'path-item', at(AT_PATH))?.is;

    expect(path?.operations.map((one) => one.method)).toEqual([
      { method: 'get' },
      { method: 'post' },
    ]);
    expect(path?.parameters.map((one) => one.edge.target)).toEqual([
      {
        state: 'resolved',
        to: at(AT_PATH, { step: 'parameter', name: 'subject', location: 'path' }),
      },
    ]);
    expect(partsOf(root.definitions.parameter).map((one) => one.is.name)).toEqual([
      'subject',
      'limit',
    ]);
    expect(faultsIn(root)).toEqual([]);
  });

  it('with an operation’s parameter in place of its path’s', () => {
    const root = given(whole(described({}, {}, { parameters: [SUBJECT_PARAMETER] })));

    expect(root.definitions.parameter.map((one) => one.id.place.length)).toEqual([2, 3]);
    expect(faultsIn(root)).toEqual([]);
  });

  it('with what a query parameter leaves unsaid filled, and the record saying so', () => {
    const root = given(whole(described({ parameters: [SUBJECT_PARAMETER, QUERY] })));
    const id = at(...AT_OPERATION, { step: 'parameter', name: 'limit', location: 'query' });

    expect(partAt(root, 'parameter', id)?.is).toMatchObject({
      required: false,
      carried: { styled: { style: 'form', explode: true, reserved: false } },
    });
    const unsaid = root.record.unsaid.filter(({ of }) => isDeepStrictEqual(of, id));
    expect(unsaid.map(({ fact }) => fact)).toEqual([
      'required',
      'style',
      'explode',
      'reserved',
      'deprecated',
      'may-be-empty',
    ]);
  });

  it('with a name in two places told apart', () => {
    const query = { ...QUERY, name: 'subject' };

    expect(
      given(whole(described({ parameters: [SUBJECT_PARAMETER, query] }))).definitions.parameter,
    ).toHaveLength(2);
  });

  it('with a body that does not say it is required', () => {
    const requestBody = { content: { 'application/json': { schema: {} } } };
    const root = given(whole(described({ requestBody })));
    const id = at(...AT_OPERATION, { step: 'body' });

    expect(partAt(root, 'body', id)?.is.required).toBe(false);
    expect(root.record.unsaid).toContainEqual({ of: id, fact: 'required', from: 'the text' });
  });

  it('with a server’s address as its parts, and its variables', () => {
    const region = { default: 'eu', enum: ['eu', 'us'], description: 'Where' };
    const servers = [
      { url: 'https://{region}.a/{base}', variables: { region, base: { default: '' } } },
    ];
    const root = given(whole(described({}, { servers })));

    expect(root.entry).toMatchObject({
      api: {
        servers: [
          {
            address: address('https://', { variable: 'region' }, '.a/', { variable: 'base' }),
            variables: new Map([
              ['region', { default: 'eu', allowed: ['eu', 'us'], description: 'Where' }],
              ['base', { default: '' }],
            ]),
          },
        ],
      },
    });
    expect(faultsIn(root)).toEqual([]);
  });

  it('with the version of its source in the record, and not in what it says', () => {
    const [one, other] = ['3.1.0', '3.1.1'].map((openapi) =>
      given(whole(described({}, { openapi }))),
    );

    expect([one?.record.versions, other?.record.versions]).toEqual([
      [{ of: at().resource, is: { major: 3n, minor: 1n, patch: 0n } }],
      [{ of: at().resource, is: { major: 3n, minor: 1n, patch: 1n } }],
    ]);
    expect({ ...one, record: undefined }).toEqual({ ...other, record: undefined });
  });

  it('with a tag the document does not declare, by its name', () => {
    const root = given(whole(described({ tags: ['lists', 'lost'] })));

    expect(root.definitions.operation[0]?.is.tags.map((one) => one.target)).toEqual([
      { state: 'resolved', to: at({ step: 'part', kind: 'tag', name: 'lists' }) },
      { state: 'undeclared', called: { by: 'name', name: 'lost' } },
    ]);
    expect(faultsIn(root)).toEqual([]);
  });

  it('with an operation that has no name, and a path that has no operation', () => {
    const root = given(whole({ ...DOCUMENT, paths: { '/a': { get: {} }, '/b': {} } }));

    expect(root.definitions.operation.map((one) => one.is.name)).toEqual([undefined]);
    expect(root.definitions['path-item']).toHaveLength(2);
  });

  it.each<[string, object, string, Steps]>([
    [
      'two operations of one name',
      described({}, {}, { put: OPERATION }),
      'validity',
      ['paths', PATH, 'put'],
    ],
    [
      'responses that hold no response',
      { ...DOCUMENT, paths: { '/a': { get: { responses: {} } } } },
      'validity',
      ['paths', '/a', 'get', 'responses'],
    ],
    [
      'two paths that differ only in a variable’s name',
      { ...DOCUMENT, paths: { '/{a}': {}, '/{b}': {} } },
      'validity',
      ['paths', '/{b}'],
    ],
    [
      'a path that does not start with /',
      { ...DOCUMENT, paths: { a: {} } },
      'validity',
      ['paths', 'a'],
    ],
    [
      'an extension among the paths',
      { ...DOCUMENT, paths: { 'x-a': 1 } },
      'NOT-YET-BUILT',
      ['paths', 'x-a'],
    ],
    [
      'a path that is a reference, its variable not called missing',
      { ...DOCUMENT, paths: { [PATH]: { $ref: '#/a', get: {} } } },
      'NOT-YET-BUILT',
      ['paths', PATH, '$ref'],
    ],
  ])('but not with %s', (_name, document, of, steps) => {
    expect(refusals(document, whole).map(([kind, where]) => [kind, where])).toEqual([[of, steps]]);
  });

  it('and a schema not read does not hide that a parameter is missing', () => {
    const document = described({ parameters: [] });
    const result = readDocument(sourceOf(JSON.stringify(document)), (node) =>
      notYetBuilt(node, 'a keyword', 'enum'),
    );

    expect(result.ok ? [] : result.error.map(({ kind, at: { steps } }) => [kind, steps])).toEqual([
      ['NOT-READ', IN_OPERATION],
    ]);
  });
});

describe('Oak’s one operation, asked for by name', () => {
  it('gives the same operation, and nothing of it is refused', () => {
    const root = given(readTextOf(OAK));
    const { definitions } = root;
    const cut = rootOf(described()).definitions;

    expect(faultsIn(root)).toEqual([]);
    expect(definitions.operation.map((one) => one.id)).toEqual(cut.operation.map((one) => one.id));
    expect(definitions.parameter.map((one) => one.id)).toEqual(cut.parameter.map((one) => one.id));
    expect(definitions.media).toEqual(cut.media);
    expect(definitions.scheme).toEqual(cut.scheme);
    expect(definitions.tag).toHaveLength(9);
    expect(definitions.shape.map((one) => one.id)).toEqual(ERRORS.map((name) => at(named(name))));
  });
});

describe('what is not read is refused where it stands', () => {
  const RESPONSES: Steps = [...IN_OPERATION, 'responses'];
  const ok = (more: object): object => ({ responses: { '200': { description: 'ok', ...more } } });
  const json = (more: object): object => ok({ content: { 'application/json': more } });

  it.each<[string, object, Steps]>([
    ['the document', described({}, { webhooks: {} }), ['webhooks']],
    [
      'what is said of the API',
      described({}, { info: { ...DOCUMENT.info, license: { name: 'OGL' } } }),
      ['info', 'license'],
    ],
    [
      'external documentation',
      described({}, { externalDocs: { url: '/', 'x-a': 1 } }),
      ['externalDocs', 'x-a'],
    ],
    ['a server', described({}, { servers: [{ url: '/', 'x-a': {} }] }), ['servers', '0', 'x-a']],
    [
      'a variable of a server',
      described({}, { servers: [{ url: '/', variables: { a: { default: '', 'x-a': 1 } } }] }),
      ['servers', '0', 'variables', 'a', 'x-a'],
    ],
    [
      'a tag',
      described({}, { tags: [{ name: 'lists', externalDocs: {} }] }),
      ['tags', '0', 'externalDocs'],
    ],
    [
      'the components',
      described({}, { components: { ...DOCUMENT.components, headers: {} } }),
      ['components', 'headers'],
    ],
    [
      'a security scheme',
      described({}, schemeOf({ type: 'http', scheme: 'bearer', 'x-a': 1 })),
      ['components', 'securitySchemes', 'bearerAuth', 'x-a'],
    ],
    ['a path', described({}, {}, { servers: [] }), ['paths', PATH, 'servers']],
    ['an operation', described({ callbacks: {} }), [...IN_OPERATION, 'callbacks']],
    [
      'a parameter',
      described({ parameters: [{ ...SUBJECT_PARAMETER, style: 'label' }] }),
      [...IN_OPERATION, 'parameters', '0', 'style'],
    ],
    [
      'a parameter that is a reference',
      described({ parameters: [{ $ref: '#/components/parameters/subject' }] }),
      [...IN_OPERATION, 'parameters', '0', '$ref'],
    ],
    ['the responses', described({ responses: { 'x-a': {} } }), [...RESPONSES, 'x-a']],
    ['a response', described(ok({ links: {} })), [...RESPONSES, '200', 'links']],
    [
      'a header',
      described(ok({ headers: { Location: { schema: {}, example: '/' } } })),
      [...RESPONSES, '200', 'headers', 'Location', 'example'],
    ],
    [
      'a body',
      described({ requestBody: { content: {}, 'x-a': 1 } }),
      [...IN_OPERATION, 'requestBody', 'x-a'],
    ],
    [
      'a media type',
      described(json({ examples: {} })),
      [...RESPONSES, '200', 'content', 'application/json', 'examples'],
    ],
  ])('a field of %s', (_name, document, steps) => {
    expect(refusals(document)).toEqual([['NOT-YET-BUILT', steps, steps.at(-1)]]);
  });

  it.each<[string, object, Steps, string]>([
    ['a version', described({}, { openapi: '3.2.0' }), ['openapi'], '3.2.0'],
    [
      'a variable of a server that is not described',
      described({}, { servers: [{ url: 'https://{a}', variables: { b: { default: '' } } }] }),
      ['servers', '0', 'url'],
      'a',
    ],
    [
      'a place of a parameter',
      described({ parameters: [SUBJECT_PARAMETER, { in: 'cookie', name: 'subject' }] }),
      [...IN_OPERATION, 'parameters', '1', 'in'],
      'cookie',
    ],
    [
      'a security scheme not defined',
      described({ security: [{ lost: [] }] }),
      [...IN_OPERATION, 'security', '0', 'lost'],
      'lost',
    ],
    [
      'a media type',
      described(ok({ content: { 'text/csv': {} } })),
      [...RESPONSES, '200', 'content', 'text/csv'],
      'text/csv',
    ],
  ])('%s', (_name, document, steps, why) => {
    expect(refusals(document)).toEqual([['NOT-YET-BUILT', steps, why]]);
  });

  it('a kind of security scheme', () => {
    expect(refusals(described({}, schemeOf({ type: 'mutualTLS' })))).toContainEqual([
      'NOT-YET-BUILT',
      ['components', 'securitySchemes', 'bearerAuth', 'type'],
      'mutualTLS',
    ]);
  });

  it('a path whose braces are out of place, whatever its parameters are', () => {
    const paths = { '/subjects/{subject': { get: OPERATION } };

    expect(refusals(described({}, { paths }))).toEqual([
      ['NOT-YET-BUILT', ['paths', '/subjects/{subject'], 'a variable opens and is not closed'],
    ]);
  });

  it('every one at once, the schemas’ own among them', () => {
    const refusing = (node: SourceNode): ReturnType<ReadShape> =>
      node.place.steps.includes('parameters') ? notYetBuilt(node, 'a keyword', 'enum') : stub(node);
    const result = read(described({ callbacks: {} }), refusing);

    expect(result.ok ? [] : result.error.map(({ why }) => why.because)).toEqual([
      'callbacks',
      'enum',
    ]);
  });
});

describe('a document that is not valid is not read', () => {
  it.each<[string, object, string, string]>([
    ['with no subtype', { json: {} }, 'json', 'a type is followed by /'],
    [
      'written twice',
      { 'application/json': {}, 'Application/JSON': {} },
      'Application/JSON',
      'a media type is another of the same content, written otherwise',
    ],
  ])('a media type %s', (_name, content, key, why) => {
    const responses = { '200': { description: 'ok', content } };

    expect(refusals(described({ responses }))).toEqual([
      ['validity', [...IN_OPERATION, 'responses', '200', 'content', key], why],
    ]);
  });

  const parameters = (...given: readonly object[]): object => described({ parameters: given });
  const IN_PARAMETERS: Steps = [...IN_OPERATION, 'parameters'];

  it.each<[string, object, string, Steps]>([
    ['of no version', described({}, { openapi: undefined }), 'version', []],
    ['of a version not read', described({}, { openapi: '3.0.3' }), 'version', ['openapi']],
    ['with no title', described({}, { info: { version: '1' } }), 'validity', ['info']],
    ['with text that is not', described({ summary: 7 }), 'validity', [...IN_OPERATION, 'summary']],
    [
      'with two tags of one name',
      described({}, { tags: [{ name: 'lists' }, { name: 'lists' }] }),
      'validity',
      ['tags', '1', 'name'],
    ],
    ['whose path has a variable and no parameter', parameters(), 'validity', IN_OPERATION],
    [
      'whose parameter is not in the path',
      parameters(SUBJECT_PARAMETER, { ...SUBJECT_PARAMETER, name: 'other' }),
      'validity',
      [...IN_PARAMETERS, '1', 'name'],
    ],
    [
      'with one parameter twice',
      parameters(SUBJECT_PARAMETER, SUBJECT_PARAMETER),
      'validity',
      [...IN_PARAMETERS, '1', 'name'],
    ],
    [
      'whose path parameter is not required',
      parameters({ ...SUBJECT_PARAMETER, required: false }),
      'validity',
      [...IN_PARAMETERS, '0', 'required'],
    ],
    [
      'whose path parameter does not say it is required',
      parameters({ ...SUBJECT_PARAMETER, required: undefined }),
      'validity',
      [...IN_PARAMETERS, '0'],
    ],
    [
      'whose server has a variable that may take no value',
      described({}, { servers: [{ url: '/{a}', variables: { a: { default: '', enum: [] } } }] }),
      'validity',
      ['servers', '0', 'variables', 'a', 'enum'],
    ],
    [
      'with two operations of one name',
      described({}, {}, { put: OPERATION }),
      'validity',
      ['paths', PATH, 'put'],
    ],
  ])('%s', (_name, document, of, steps) => {
    expect([...new Set(refusals(document).map(([kind]) => kind))]).toEqual([of]);
    expect(refusals(document).map(([, where]) => where)).toContainEqual(steps);
  });

  it('and then only what makes it so is given', () => {
    expect(refusals(described({ summary: 7, callbacks: {} }))).toHaveLength(1);
  });
});

it('asking for an operation the document does not name is refused where its paths are', () => {
  expect(refusals(described({ operationId: 'another' }))).toEqual([
    ['reference with no target', ['paths'], { says: 'no operation', name: NAME }],
  ]);
});
