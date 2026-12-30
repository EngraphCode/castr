/**
 * Two real documents that name none of their operations, each converted whole. What is found
 * at a path and a method, in every output, is what the document's own text states there.
 *
 * Both are hey-api's, unchanged: one with three operations at one path and schemas written in
 * place, one with a request body and named schemas that refer to each other.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { Ajv2020 } from 'ajv/dist/2020.js';
import { load as loadYaml } from 'js-yaml';
import { afterAll, describe, expect, it } from 'vitest';

import { isJsonObject } from '../../rows/json.js';
import type { JsonObject } from '../../rows/json.js';
import { faultsIn } from '../root.js';
import type { Root } from '../root.js';

import { closeObjects } from './close.js';
import { selectOperations } from './edit/select.js';
import { MODES } from './proof/agree.js';
import { compared, inEndpoints, inTypes, inZod, walk } from './proof/boundaries.js';
import { judge } from './proof/samples.js';
import { statedSchemas } from './proof/stated.js';
import {
  comparison,
  compared as comparedTypes,
  compileWhole,
  folderWith,
  objectionsIn,
  removeFolder,
} from './proof/whole.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './result.js';
import { endpointsOf, writeEndpointsModule } from './write/endpoints/module.js';
import { alone, writeJsonSchemas } from './write/json-schema/document.js';
import { writeTypesModule } from './write/types/module.js';
import { loadFrom, schemaAt } from './write/zod/by-hand.js';
import { writeZodModule } from './write/zod/module.js';

const LIBRARY = join(
  import.meta.dirname,
  '../../../tests-transforms/__fixtures__/library/hey-api/3.1.x',
);

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function rootOf(text: string): Root {
  const source = given(readText(text, 'yaml'));
  const read = given(readDocument(source, (node) => readSchema(node, source)));
  const { root } = given(closeObjects(read));
  expect(faultsIn(root)).toEqual([]);
  return root;
}

function rawOf(text: string): JsonObject {
  const raw: unknown = loadYaml(text);
  if (!isJsonObject(raw)) {
    throw new TypeError('the document is no object');
  }
  return raw;
}

describe.each([
  ['enum-inline.yaml', ['get /foo', 'post /foo', 'put /foo'], 6],
  ['transforms-schemas-name.yaml', ['get /users', 'post /posts'], 7],
])('%s', (file, operations, schemas) => {
  const text = readFileSync(join(LIBRARY, file), 'utf8');
  const raw = rawOf(text);
  const root = rootOf(text);
  const stated = statedSchemas(raw);
  const addresses = stated.map(({ address }) => address);
  const folder = folderWith({
    'schemas.ts': given(writeZodModule(root)),
    'schemas.mjs': given(writeZodModule(root)),
    'types.ts': given(writeTypesModule(root)),
    'endpoints.ts': given(writeEndpointsModule(root)),
    'compare.ts': comparison({ addresses, statuses: new Map() }),
  });

  afterAll(() => {
    removeFolder(folder);
  });

  it('names no operation, and every output has each where the text has it', async () => {
    const said = walk(raw);
    const endpoints = given(endpointsOf(root));
    const outputs = [
      inTypes(join(folder, 'types.ts')),
      inZod(await loadFrom(folder, 'schemas.mjs')),
      inEndpoints(endpoints),
    ];

    expect(text).not.toContain('operationId');
    expect(said.map(({ name }) => name)).toEqual(operations);
    for (const output of outputs) {
      expect(compared(said, output)).toEqual({ matched: operations.length, differing: [] });
    }
    expect(await loadFrom(folder, 'endpoints.ts')).toHaveProperty('endpoints', endpoints);
    expect(endpoints.filter((one) => 'name' in one)).toEqual([]);
  });

  it('is decided at each address, in Zod and in JSON Schema, as Ajv decides its text', async () => {
    const module = await loadFrom(folder, 'schemas.mjs');
    const written = given(writeJsonSchemas(root));
    const { components } = raw;
    const named = isJsonObject(components) ? components['schemas'] : undefined;

    expect(stated).toHaveLength(schemas);
    for (const { address, schema } of stated) {
      const zod = schemaAt(module, ...address);
      const validate = new Ajv2020({ strict: false }).compile(given(alone(written, ...address)));
      const wrong = judge(schema, named).samples.filter(({ value, accepted }) => {
        const { success, data } = zod.safeParse(value);
        const kept = !success || isDeepStrictEqual(data, value);
        return success !== accepted || validate(value) !== accepted || !kept;
      });
      expect([address, wrong]).toEqual([address, []]);
    }
  });

  it.each(MODES)('has one type at each address in Zod and in the types, %s', (_mode, exact) => {
    const program = compileWhole(folder, ['compare.ts'], exact);

    expect(objectionsIn(program)).toEqual([]);
    expect(comparedTypes(program, join(folder, 'compare.ts'))).toEqual({
      mismatches: [],
      keys: [],
      anys: [],
      statuses: [],
    });
  });
});

it('one is chosen by its path and method, and the others are dropped', () => {
  const root = rootOf(readFileSync(join(LIBRARY, 'enum-inline.yaml'), 'utf8'));
  const put = { by: 'address', path: '/foo', method: { method: 'put' } } as const;
  const chosen = given(
    selectOperations(root, { which: 'keep', operations: [put], unused: 'drop' }),
  );

  expect(given(endpointsOf(chosen)).map(({ path, method }) => [path, method])).toEqual([
    ['/foo', 'put'],
  ]);
});
