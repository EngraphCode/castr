/**
 * A document written from the root: what its source stated comes back as it was stated,
 * and what has no writing is refused and never dropped.
 */

import { describe, expect, it } from 'vitest';

import { DOCUMENT, STRING, at, identified, named } from '../../../build.js';
import type { Constant, Shape } from '../../../model.js';
import { partsOf } from '../../../root.js';
import type { Defined, Kind, Root } from '../../../root.js';
import { readVersion } from '../../grammar/version.js';
import { readDocument } from '../../read/boundary.js';
import { readText } from '../../read/source.js';

import { writeDocument } from './document.js';

const JSON_CONTENT = { 'application/json': { schema: {} } };
const ID = { name: 'id', in: 'path', required: true, schema: {} };
const GET = {
  operationId: 'get',
  tags: ['declared', 'not declared'],
  security: [{ key: [] }, {}],
  parameters: [{ name: 'limit', in: 'query', required: false, schema: {} }],
  requestBody: { description: 'Sent', required: false, content: JSON_CONTENT },
  responses: {
    '200': {
      description: 'ok',
      headers: { Trace: { required: true, schema: {} } },
      content: JSON_CONTENT,
    },
    '4XX': { description: 'yours' },
    default: { description: 'any other' },
  },
};
const WHOLE = {
  openapi: '3.1.0',
  info: { title: 'An API', version: '1', summary: 'Short', description: 'Long' },
  servers: [
    { url: 'https://a.example', description: 'Live' },
    {
      url: 'https://{region}.example/{base}',
      variables: {
        region: { default: 'eu', enum: ['eu', 'us'], description: 'Where' },
        base: { default: '' },
      },
    },
  ],
  security: [{ key: ['read'] }],
  tags: [{ name: 'declared', description: 'A tag' }],
  externalDocs: { url: '/docs', description: 'More' },
  paths: { '/a/{id}': { parameters: [ID], get: GET }, '/b': {} },
  components: {
    schemas: { 'a.B': {} },
    securitySchemes: { key: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
};
const LEAST = { openapi: '3.1.0', info: { title: 'An API', version: '1' }, paths: {} };
const WITH_NO_PATHS = {
  openapi: '3.1.0',
  info: { title: 'An API', version: '1' },
  components: { schemas: { A: {} } },
};

function read(document: object): Root {
  const source = readText(JSON.stringify(document), 'json');
  const root = source.ok
    ? readDocument(source.value, () => ({ ok: true, value: STRING, places: [] }))
    : undefined;
  if (root?.ok !== true) {
    throw new Error('the test’s own document is not read');
  }
  return root.value;
}

function written(root: Root): ReturnType<typeof writeDocument> {
  return writeDocument(root, () => ({ ok: true, value: {} }));
}

describe('a document comes back as it was stated', () => {
  it.each([
    ['with all that is read', WHOLE],
    ['with the least', LEAST],
    ['that states no paths', WITH_NO_PATHS],
    ['with an operation that states no responses', { ...LEAST, paths: { '/': { get: {} } } }],
  ])('%s', (_name, document) => {
    expect(written(read(document))).toEqual({ ok: true, value: document });
  });

  it.each([
    ['3.1.2', '3.1.2'],
    ['3.2.0', '3.1.0'],
    [undefined, '3.1.0'],
  ])('and one whose source was in %s is in %s', (version, openapi) => {
    const { versions: _read, ...record } = read(WHOLE).record;
    const parts = version === undefined ? undefined : readVersion(version);
    const stated: Root['record'] =
      parts === undefined ? record : { ...record, versions: [{ of: DOCUMENT, is: parts }] };

    expect(written({ ...read(WHOLE), record: stated })).toMatchObject({ value: { openapi } });
  });

  it('and a fact that has changed since is stated, whatever the record says', () => {
    const root = changed(read(WHOLE), 'operation', (is) => ({ ...is, deprecated: true }));

    expect(written(root)).toMatchObject({
      value: { paths: { '/a/{id}': { get: { deprecated: true } } } },
    });
  });

  it('and every fact is stated where no record says it was not', () => {
    const value = written({
      ...read(WHOLE),
      record: { written: [], places: [], closed: [], ignored: [], unsaid: [] },
    });

    expect(value).toMatchObject({
      value: {
        paths: {
          '/a/{id}': {
            parameters: [{ ...ID, style: 'simple', explode: false, deprecated: false }],
            get: {
              deprecated: false,
              parameters: [
                {
                  style: 'form',
                  explode: true,
                  deprecated: false,
                  allowReserved: false,
                  allowEmptyValue: false,
                },
              ],
            },
          },
        },
      },
    });
  });
});

function changed<K extends Kind>(
  root: Root,
  kind: K,
  change: (is: Defined<K>['is']) => Defined<K>['is'],
): Root {
  const all: readonly Defined<K>[] = partsOf<K>(root.definitions[kind]);
  const held = all.map((one) => ({ ...one, is: change(one.is) }));
  return { ...root, definitions: { ...root.definitions, [kind]: held } };
}

describe('what has no writing is refused', () => {
  const root = read(WHOLE);
  const SAID: Constant = { kind: 'null' };
  const EXTENDED = { extensions: new Map([['x-a', SAID]]) };
  const extended = (kind: Exclude<Kind, 'shape'>): Root => ({
    ...root,
    definitions: {
      ...root.definitions,
      [kind]: partsOf<Kind>(root.definitions[kind]).map((one) => ({
        ...one,
        is: { ...one.is, ...EXTENDED },
      })),
    },
  });
  const api = (more: object): Root =>
    root.entry.entry === 'api'
      ? { ...root, entry: { entry: 'api', api: { ...root.entry.api, ...more } } }
      : root;
  const adding = (kind: 'shape' | 'example', id: Defined<'shape'>['id']): Root => {
    const shape: Defined<'shape'> = { id, aliases: [], is: STRING };
    const value = { given: 'data', data: SAID } as const;
    const example: Defined<'example'> = { id, aliases: [], is: { value, extensions: new Map() } };
    const { definitions } = root;
    return {
      ...root,
      definitions:
        kind === 'shape'
          ? { ...definitions, shape: [...definitions.shape, shape] }
          : { ...definitions, example: [example] },
    };
  };
  const whys = (value: Root): readonly string[] => {
    const result = written(value);
    return result.ok ? [] : [...new Set(result.error.map(({ why }) => why.because))];
  };

  it.each([
    'path-item',
    'operation',
    'parameter',
    'header',
    'body',
    'media',
    'response',
    'scheme',
    'tag',
  ] as const)('a field with no writer, in each kind of part: %s', (kind) => {
    expect(whys(extended(kind))).toEqual(['extensions']);
  });

  it.each<[string, Root, string]>([
    ['a field of the API', api(EXTENDED), 'extensions'],
    ['a webhook', api({ webhooks: new Map([['a', {}]]) }), 'webhooks'],
    [
      'a server’s name',
      api({ servers: [{ address: [], name: 'a', variables: new Map() }] }),
      'name',
    ],
    ['a definition nothing uses', adding('example', at(named('a'))), 'nothing written uses it'],
    [
      'a schema that is not filed under a name',
      adding('shape', at(named('a'), { step: 'field', name: 'b' })),
      'it is not filed under a name',
    ],
    [
      'another resource',
      {
        ...root,
        resources: [...root.resources, { id: identified('b'), dynamicAnchors: new Map() }],
      },
      'b',
    ],
    [
      'an operation that is not where it is used',
      { ...root, definitions: { ...root.definitions, operation: [] } },
      'operation',
    ],
    [
      'a path parameter that may be empty',
      changed(root, 'parameter', (is) => ({ ...is, location: 'path', mayBeEmpty: true })),
      'path',
    ],
    [
      'a response that says nothing of itself',
      changed(root, 'response', ({ description, ...is }) =>
        description === 'yours' ? is : { ...is, description: 'a' },
      ),
      'it has no description',
    ],
    [
      'an operation whose responses are empty',
      changed(root, 'operation', (is) => ({ ...is, responses: [] })),
      'there is none',
    ],
  ])('%s', (_name, value, why) => {
    expect(whys(value)).toContain(why);
  });

  it('a schema its writer refuses', () => {
    const shapes: Shape[] = [];
    const result = writeDocument(root, (shape, of) => {
      shapes.push(shape);
      return {
        ok: false,
        error: [
          {
            stage: 'write',
            kind: 'NOT-YET-BUILT',
            at: of,
            why: { of: 'shapes', because: 'string' },
          },
        ],
      };
    });

    expect(result.ok ? [] : result.error).toHaveLength(shapes.length);
    expect(shapes).toHaveLength(6);
  });

  it('a document that is one schema', () => {
    const id = { resource: DOCUMENT, place: [] };

    expect(whys({ ...root, entry: { entry: 'shape', at: id } })).toEqual(['it has no API']);
  });
});
