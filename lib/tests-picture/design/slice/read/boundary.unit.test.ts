/**
 * One operation read into the root, with a stub in place of the reader of schemas: what
 * is held of it, and that nothing the reader does not know is passed over.
 */

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { STRING, at, named } from '../../build.js';
import { address, method, on, range } from '../../build-boundary.js';
import type { Shape, Step } from '../../model.js';
import { definitionAt, faultsIn } from '../../root.js';
import type { Root } from '../../root.js';

import { readOperation } from './boundary.js';
import { nodeAt } from './pointer.js';
import { notYetBuilt, readText } from './source.js';
import type { Read, Rejection, SourceNode, Steps } from './source.js';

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
function stub(node: SourceNode): Read<Shape> {
  const reference = nodeAt(node, ['$ref']);
  if (reference?.kind !== 'string') {
    return { ok: true, value: STRING };
  }
  const name = ERRORS.find((one) => reference.value === `#/components/schemas/${one}`);
  return { ok: true, value: errorNamed(name ?? 'nowhere') };
}

function read(document: object, readShape = stub): Read<Root> {
  return readTextOf(JSON.stringify(document), readShape);
}

function readTextOf(text: string, readShape = stub): Read<Root> {
  const source = readText(text, 'json');
  if (!source.ok) {
    throw new Error('the test’s own document is not well formed');
  }
  return readOperation(source.value, NAME, readShape);
}

function rootOf(document: object): Root {
  const result = read(document);
  if (!result.ok) {
    throw new Error(JSON.stringify(result.error));
  }
  return result.value;
}

/** Each refusal as its kind, or its case where it is not read, where it is, and why. */
function refusals(document: object): readonly (readonly [string, Steps, string])[] {
  const result = read(document);
  if (result.ok) {
    throw new Error('read, where a refusal was expected');
  }
  return result.error.map((one: Rejection) => [
    one.kind === 'NOT-READ' ? one.case : one.kind,
    one.place.steps,
    one.why,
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

  it('at its address, with the address’s own text, by its method', () => {
    const [path] = root.entry.entry === 'api' ? root.entry.api.paths : [];
    const item = definitionAt(root, 'path-item', at(AT_PATH))?.is;

    expect(path?.template).toBe(PATH);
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
    expect(definitionAt(root, 'scheme', to)?.is.by).toEqual({ scheme: 'http', name: 'bearer' });
  });

  it('with its parameter, and the style its place gives one that states none', () => {
    const id = at(...AT_OPERATION, { step: 'parameter', name: 'subject', location: 'path' });

    expect(operation?.parameters).toHaveLength(1);
    expect(definitionAt(root, 'parameter', id)?.is).toEqual({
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
    expect(operation?.responses.map((one) => one.on)).toEqual([on(200), on(400), on(401), on(404)]);

    const shapes = [200, 400, 401, 404].map((code) => {
      const place = [...AT_OPERATION, { step: 'response', on: on(code) } as const];
      const response = definitionAt(root, 'response', at(...place))?.is;
      expect(response?.content.map((one) => [one.text, one.range])).toEqual([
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

describe('Oak’s own document', () => {
  it('gives the same operation, and nothing of it is refused', () => {
    const oak = readFileSync(
      new URL(
        '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
        import.meta.url,
      ),
      'utf8',
    );
    const result = readTextOf(oak);
    if (!result.ok) {
      throw new Error(JSON.stringify(result.error));
    }
    const { definitions } = result.value;
    const cut = rootOf(described()).definitions;

    expect(faultsIn(result.value)).toEqual([]);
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
    [
      'a server',
      described({}, { servers: [{ url: '/', variables: {} }] }),
      ['servers', '0', 'variables'],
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
    [
      'a path',
      described({ parameters: [] }, {}, { parameters: [SUBJECT_PARAMETER] }),
      ['paths', PATH, 'parameters'],
    ],
    ['an operation', described({ requestBody: {} }), [...IN_OPERATION, 'requestBody']],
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
    ['a response', described(ok({ headers: {} })), [...RESPONSES, '200', 'headers']],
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
      'a variable in a server’s address',
      described({}, { servers: [{ url: 'https://{a}' }] }),
      ['servers', '0', 'url'],
      'the address has a variable',
    ],
    [
      'a place of a parameter',
      described({ parameters: [SUBJECT_PARAMETER, { in: 'query', name: 'subject' }] }),
      [...IN_OPERATION, 'parameters', '1', 'in'],
      'query',
    ],
    ['a tag not declared', described({ tags: ['lost'] }), [...IN_OPERATION, 'tags', '0'], 'lost'],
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
    const refusing = (node: SourceNode): Read<Shape> =>
      node.place.steps.includes('parameters') ? notYetBuilt(node, 'a keyword', 'enum') : stub(node);
    const result = read(described({ callbacks: {} }), refusing);

    expect(result.ok ? [] : result.error.map(({ why }) => why)).toEqual(['callbacks', 'enum']);
  });
});

describe('a document that is not valid is not read', () => {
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

it('asking for an operation the document does not name is the caller’s fault', () => {
  expect(() => read(described({ operationId: 'another' }))).toThrow(NAME);
});
