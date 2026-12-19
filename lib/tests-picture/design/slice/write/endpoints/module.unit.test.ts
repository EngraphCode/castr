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

import type { Root } from '../../../root.js';
import { readDocument } from '../../read/boundary.js';
import { readSchema } from '../../read/schema.js';
import { readText } from '../../read/source.js';
import type { Result } from '../../read/source.js';
import { folderOf, loadFrom } from '../zod/by-hand.js';

import { endpointsOf, writeEndpointsModule } from './module.js';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

const TEXT = { type: 'string' };
const JSON_TEXT = { 'application/json': { schema: TEXT } };
const DOCUMENT = {
  openapi: '3.1.0',
  info: { title: 'A small API', version: '1' },
  security: [{ basic: [] }],
  paths: {
    '/things/{thing}.json': {
      parameters: [
        { name: 'thing', in: 'path', required: true, schema: TEXT },
        { name: 'page', in: 'query', schema: TEXT },
      ],
      get: {
        operationId: 'one thing',
        parameters: [{ name: 'page', in: 'query', required: true, schema: TEXT }],
        security: [{ basic: [], bearer: ['read'] }, {}],
        responses: {
          200: { description: 'Found', content: JSON_TEXT },
          302: { description: 'Elsewhere', headers: { Location: { schema: TEXT } } },
          '4XX': { description: 'Not found', content: JSON_TEXT },
          default: { description: 'Otherwise' },
        },
      },
      post: {
        requestBody: { required: true, content: JSON_TEXT },
        responses: { 204: { description: 'Done' } },
      },
    },
  },
  components: {
    securitySchemes: {
      basic: { type: 'http', scheme: 'basic' },
      bearer: { type: 'http', scheme: 'bearer' },
    },
  },
};

const SIMPLE = { style: 'simple', explode: false, reserved: false };
const FORM = { style: 'form', explode: true, reserved: false };
const THING = { name: 'thing', in: 'path', required: true, ...SIMPLE };
const AT = {
  path: '/things/{thing}.json',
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
    parameters: [{ name: 'page', in: 'query', required: true, ...FORM }, THING],
    responses: [
      { status: '200', content: ['application/json'], headers: [] },
      { status: '302', content: [], headers: [{ name: 'Location', required: false, ...SIMPLE }] },
      { status: '4XX', content: ['application/json'], headers: [] },
      { status: 'default', content: [], headers: [] },
    ],
    security: [
      [
        { scheme: 'basic', asks: [] },
        { scheme: 'bearer', asks: ['read'] },
      ],
      [],
    ],
    servers: ANYWHERE,
  },
  {
    ...AT,
    method: 'post',
    parameters: [THING, { name: 'page', in: 'query', required: false, ...FORM }],
    body: { required: true, content: ['application/json'] },
    responses: [{ status: '204', content: [], headers: [] }],
    security: [[{ scheme: 'basic', asks: [] }]],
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
    return new Set(
      result.ok ? [] : result.error.map(({ capability, why }) => `${capability}: ${why}`),
    );
  }

  it('refuse what would change a call and is not built', () => {
    const { operation, parameter } = root.definitions;
    const servers = operation.map((one) => ({ ...one, is: { ...one.is, servers: [] } }));
    const empty = parameter.map((one) => ({ ...one, is: { ...one.is, mayBeEmpty: true } }));

    expect(refusals({ operation: servers })).toEqual(new Set(['servers: a list of none']));
    expect(refusals({ parameter: empty })).toEqual(new Set(['parameter: mayBeEmpty']));
    expect(refusals({ scheme: [] })).toEqual(
      new Set(['references: the document does not hold the target']),
    );
  });
});
