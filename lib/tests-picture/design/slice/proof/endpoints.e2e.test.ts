/**
 * The definitions of Oak's endpoints hold every fact that SPEC-E-1 promises: each is compared
 * whole with one made here from the document's raw JSON, which uses nothing of the reader or
 * of the writer. So a fact left out, added or changed is a difference.
 */

import { readFileSync, rmSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isJsonObject, membersOf } from '../../../rows/json.js';
import type { JsonObject } from '../../../rows/json.js';
import { isPart } from '../../root.js';
import type { Defined, Kind, Reused, Root } from '../../root.js';
import { closeObjects } from '../close.js';
import { readDocument } from '../read/boundary.js';
import { readSchema } from '../read/schema.js';
import { readText } from '../read/source.js';
import type { Result } from '../result.js';
import { endpointsOf, writeEndpointsModule } from '../write/endpoints/module.js';
import type { Endpoint, SchemaAddress } from '../write/endpoints/endpoint.js';
import { alone, writeJsonSchemas } from '../write/json-schema/document.js';
import { folderOf, loadFrom, schemaAt } from '../write/zod/by-hand.js';
import { writeZodModule } from '../write/zod/module.js';

import { statedSchemas } from './stated.js';

const OAK = readFileSync(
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

//#region what the raw JSON says

function objectOf(value: unknown): JsonObject {
  if (!isJsonObject(value)) {
    throw new TypeError('not an object', { cause: value });
  }
  return value;
}

function listOf(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError('not a list', { cause: value });
  }
  return value;
}

/** These fields as they are stated, and none of the others. An unknown one is an error. */
function only(part: JsonObject, kept: readonly string[], ...others: readonly string[]): JsonObject {
  const unknown = membersOf(part).filter(([key]) => ![...kept, ...others].includes(key));
  if (unknown.length > 0) {
    throw new Error('the document says what this walk does not know', { cause: unknown });
  }
  return Object.fromEntries(membersOf(part).filter(([key]) => kept.includes(key)));
}

const SIMPLE = { style: 'simple', explode: false, reserved: false };
const FORM = { style: 'form', explode: true, reserved: false };

/** A template as its text and its variables, which stand in braces. */
function partsOf(template: string): readonly JsonObject[] {
  return template
    .split(/[{}]/u)
    .map((text, index) =>
      index % 2 === 0 ? { part: 'text', text } : { part: 'variable', name: text },
    )
    .filter((part) => part.text !== '');
}

function contentOf(part: JsonObject, address: readonly string[]): readonly JsonObject[] {
  return membersOf(objectOf(part['content'] ?? {})).map(([mediaType, media]) => {
    only(objectOf(media), [], 'schema');
    return { mediaType, schema: [...address, mediaType] };
  });
}

function parameterOf(value: unknown, place: readonly string[]): JsonObject {
  const part = objectOf(value);
  const { name, in: location } = part;
  return {
    required: false,
    deprecated: false,
    ...only(part, ['name', 'in', 'description', 'required'], 'schema'),
    ...(location === 'query' ? FORM : SIMPLE),
    schema: ['parameters', ...place, String(location), String(name)],
  };
}

function responseOf(status: string, value: unknown, place: readonly string[]): JsonObject {
  const part = objectOf(value);
  return {
    status,
    ...only(part, ['description'], 'content', 'headers'),
    content: contentOf(part, ['responses', ...place, status]),
    headers: membersOf(objectOf(part['headers'] ?? {})).map(([name, header]) => ({
      name,
      required: false,
      deprecated: false,
      ...only(objectOf(header), ['description'], 'schema'),
      ...SIMPLE,
      schema: ['headers', ...place, status, name],
    })),
  };
}

function bodyOf(value: unknown, place: readonly string[]): JsonObject {
  const part = objectOf(value);
  return {
    ...only(part, ['description', 'required'], 'content'),
    content: contentOf(part, ['bodies', ...place]),
  };
}

const STATED = objectOf(JSON.parse(OAK));
const SCHEMES = objectOf(objectOf(STATED['components'])['securitySchemes']);

function endpointOf(path: string, method: string, value: unknown): JsonObject {
  const operation = objectOf(value);
  const { operationId, requestBody, parameters = [], responses, security, tags } = operation;
  only(
    operation,
    ['operationId', 'summary', 'description', 'tags', 'security', 'parameters'],
    ...['responses', 'requestBody'],
  );
  return {
    method,
    path,
    parts: partsOf(path),
    name: operationId,
    summary: operation['summary'],
    description: operation['description'],
    tags: listOf(tags),
    deprecated: false,
    parameters: listOf(parameters).map((one) => parameterOf(one, [path, method])),
    ...(requestBody === undefined ? {} : { body: bodyOf(requestBody, [path, method]) }),
    responses: membersOf(objectOf(responses)).map(([status, one]) =>
      responseOf(status, one, [path, method]),
    ),
    security: listOf(security).map((requirement) =>
      membersOf(objectOf(requirement)).map(([scheme, asks]) => {
        const { type, scheme: name } = only(objectOf(SCHEMES[scheme]), ['type', 'scheme']);
        return { scheme, asks, kind: { by: type, name }, deprecated: false };
      }),
    ),
    servers: listOf(STATED['servers']).map((server) => {
      const { url } = only(objectOf(server), ['url']);
      return { address: url, parts: [{ part: 'text', text: url }], variables: [] };
    }),
  };
}

const EXPECTED = membersOf(objectOf(STATED['paths'])).flatMap(([path, item]) =>
  membersOf(objectOf(item)).map(([method, operation]) => endpointOf(path, method, operation)),
);

//#endregion

const source = given(readText(OAK, 'json'));
const { root } = given(
  closeObjects(given(readDocument(source, (node) => readSchema(node, source)))),
);

/** Every address of a schema that the definitions give, in their order. */
function addressesIn(endpoints: readonly Endpoint[]): readonly SchemaAddress[] {
  return endpoints.flatMap(({ parameters, body, responses }) => [
    ...parameters.map(({ schema }) => schema),
    ...(body?.content ?? []).map(({ schema }) => schema),
    ...responses.flatMap(({ content, headers }) =>
      [...content, ...headers].map(({ schema }) => schema),
    ),
  ]);
}

describe("the definitions of Oak's endpoints", () => {
  let folder = '';

  beforeAll(() => {
    folder = folderOf({
      'endpoints.ts': given(writeEndpointsModule(root)),
      'zod.mjs': given(writeZodModule(root)),
    });
  });

  afterAll(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  it('hold all that the raw JSON says of each of its 32 operations, and no more', async () => {
    expect(EXPECTED).toHaveLength(32);
    expect(given(endpointsOf(root))).toEqual(EXPECTED);
    expect(await loadFrom(folder, 'endpoints.ts')).toHaveProperty('endpoints', EXPECTED);
  });

  it('give the address of every schema of an operation, which leads to it in Zod and in JSON Schema', async () => {
    const addresses = addressesIn(given(endpointsOf(root)));
    const stated = statedSchemas(STATED).filter(({ kind }) => kind !== 'component');
    const module = await loadFrom(folder, 'zod.mjs');
    const schemas = given(writeJsonSchemas(root));

    expect(addresses).toHaveLength(203);
    expect(new Set(addresses.map((one) => JSON.stringify(one)))).toEqual(
      new Set(stated.map(({ address }) => JSON.stringify(address))),
    );
    for (const address of addresses) {
      expect(() => schemaAt(module, ...address)).not.toThrow();
      expect(alone(schemas, ...address)).toMatchObject({ ok: true });
    }
  });

  /** The root with one thing said of every part of a kind changed, as if it were misread. */
  function misread<K extends Kind>(
    kind: K,
    change: (is: Defined<K>['is']) => Defined<K>['is'],
  ): Root {
    const filed: readonly (Defined<K> | Reused<K>)[] = root.definitions[kind];
    const all = filed.filter(isPart<K>);
    const held = all.map((one) => ({ ...one, is: change(one.is) }));
    return { ...root, definitions: { ...root.definitions, [kind]: held } };
  }

  const OTHER = 'Other words';
  it.each([
    ['the summary of an operation', misread('operation', (is) => ({ ...is, summary: OTHER })), 32],
    [
      'the description of an operation',
      misread('operation', (is) => ({ ...is, description: OTHER })),
      32,
    ],
    ['the tags of an operation', misread('operation', (is) => ({ ...is, tags: [] })), 32],
    [
      'whether an operation is deprecated',
      misread('operation', (is) => ({ ...is, deprecated: true })),
      32,
    ],
    [
      'the description of a parameter',
      misread('parameter', (is) => ({ ...is, description: OTHER })),
      27,
    ],
    [
      'whether a parameter is deprecated',
      misread('parameter', (is) => ({ ...is, deprecated: true })),
      27,
    ],
    ['the description of a body', misread('body', (is) => ({ ...is, description: OTHER })), 1],
    [
      'the description of a response',
      misread('response', (is) => ({ ...is, description: OTHER })),
      32,
    ],
    ['the description of a header', misread('header', (is) => ({ ...is, description: OTHER })), 1],
    [
      'the kind of a scheme',
      misread('scheme', (is) => ({ ...is, by: { scheme: 'http', name: 'basic' } })),
      32,
    ],
  ])('are found to differ by %s', (_what, wrong, operations) => {
    const found = given(endpointsOf(wrong));
    const differing = found.filter((one, index) => !isDeepStrictEqual(one, EXPECTED[index]));

    expect(differing).toHaveLength(operations);
  });
});
