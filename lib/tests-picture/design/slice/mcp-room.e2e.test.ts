/**
 * The room the model has for MCP tool definitions: three tools, each made from what the
 * model holds of one operation, and judged from outside.
 *
 * - the tool's definition by the MCP SDK's own `ToolSchema`;
 * - its two schemas by Ajv, beside the raw document's schemas;
 * - the same schemas put together from the Zod module and converted by the SDK's server.
 *
 * Oak's document has the operation with a body and the one that answers with an array. It
 * has none whose parameters share a schema by reference, so that one is a small document.
 *
 * A tool is put together here, as its maker would do it. Castr has no writer of tools, and
 * `PLACES` says where each part of one would come from.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ToolAnnotationsSchema, ToolSchema } from '@modelcontextprotocol/sdk/types.js';
import { Ajv } from 'ajv';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { isJsonObject } from '../../rows/json.js';
import type { JsonObject } from '../../rows/json.js';
import { definitionAt } from '../root.js';
import type { Defined, Root } from '../root.js';

import { closeObjects } from './close.js';
import { load } from './proof/agree.js';
import { judge } from './proof/samples.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './result.js';
import { alone, together, writeJsonSchemas } from './write/json-schema/document.js';
import type { JsonSchemas } from './write/json-schema/document.js';
import { writeZodModule } from './write/zod/module.js';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function objectIn(value: unknown, ...keys: readonly string[]): JsonObject {
  const found = keys.reduce<unknown>((at, key) => objectIn(at)[key], value);
  if (!isJsonObject(found)) {
    throw new TypeError('not a JSON object', { cause: keys });
  }
  return found;
}

//#region the documents

const JSON_TYPE = 'application/json';

const OAK = readFileSync(
  join(
    import.meta.dirname,
    '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
  ),
  'utf8',
);

const UNIT = { $ref: '#/components/schemas/unit' };

const ONE_OF_TWO = {
  oneOf: ['unit', 'reason'].map((key) => ({
    type: 'object',
    properties: { [key]: { type: 'string' } },
    required: [key],
    additionalProperties: false,
  })),
};

/**
 * Two parameters of one named schema, an answer whose own schema is a reference, and
 * another operation's answer that is one of two objects.
 */
const SMALL = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'A small document', version: '1' },
  paths: {
    '/units/compare': {
      get: {
        operationId: 'compareUnits',
        summary: 'Compare units',
        description: 'Says what two units have in common',
        parameters: [
          { name: 'first', in: 'query', required: true, schema: UNIT },
          { name: 'second', in: 'query', schema: UNIT },
        ],
        responses: {
          '200': {
            description: 'Done',
            content: { [JSON_TYPE]: { schema: { $ref: '#/components/schemas/comparison' } } },
          },
        },
      },
    },
    '/units/find': {
      get: {
        operationId: 'findUnit',
        responses: {
          '200': { description: 'Done', content: { [JSON_TYPE]: { schema: ONE_OF_TWO } } },
        },
      },
    },
  },
  components: {
    schemas: {
      unit: { type: 'string', enum: ['fractions', 'decimals'] },
      comparison: {
        type: 'object',
        properties: { of: { type: 'array', items: UNIT }, same: { type: 'boolean' } },
        required: ['of', 'same'],
        additionalProperties: false,
      },
    },
  },
});

interface Held {
  readonly raw: JsonObject;
  readonly root: Root;
  readonly schemas: JsonSchemas;
  readonly module: unknown;
}

async function held(text: string): Promise<Held> {
  const source = given(readText(text, 'json'));
  const read = given(readDocument(source, (node) => readSchema(node, source)));
  const { root } = given(closeObjects(read));
  return {
    raw: objectIn(JSON.parse(text)),
    root,
    schemas: given(writeJsonSchemas(root)),
    module: await load(given(writeZodModule(root))),
  };
}

const IN_OAK = await held(OAK);
const IN_SMALL = await held(SMALL);

//#endregion
//#region a tool from the model

type Address = readonly string[];

/** One schema of a tool: a schema of the document as it is, or an object of several. */
type Side =
  | { readonly of: 'one'; readonly address: Address }
  | {
      readonly of: 'several';
      readonly addresses: ReadonlyMap<string, Address>;
      readonly required: readonly string[];
    };

function operationOf({ root }: Held, name: string): Defined<'operation'> {
  const found = root.definitions.operation.find(({ is }) => is.name === name);
  if (found === undefined) {
    throw new Error('no operation has this name', { cause: name });
  }
  return found;
}

/** The arguments of a tool: an operation's parameters, by name, as the model holds them. */
function parametersOf(document: Held, operation: string): Side {
  const parameters = operationOf(document, operation).is.parameters.map(({ edge }) => {
    const { target } = edge;
    const found =
      target.state === 'resolved'
        ? definitionAt(document.root, 'parameter', target.to)?.is
        : undefined;
    if (found === undefined) {
      throw new Error('the document holds no such parameter', { cause: operation });
    }
    return found;
  });
  const addresses = new Map(
    parameters.map(({ name, location }) => [
      name,
      ['operations', operation, 'parameters', location, name],
    ]),
  );
  if (addresses.size < parameters.length) {
    throw new Error('two parameters of one name, in two locations', { cause: operation });
  }
  const required = parameters.filter((one) => one.required).map(({ name }) => name);
  return { of: 'several', addresses, required };
}

function answer(operation: string): Address {
  return ['operations', operation, 'responses', '200', JSON_TYPE];
}

/** MCP wants an object at the root, so any other schema is put under a key of one. */
function wrapped(address: Address): Side {
  return { of: 'several', addresses: new Map([['result', address]]), required: ['result'] };
}

/** An object that has these schemas under its keys, and no other key. */
function shut(properties: JsonObject, required: readonly string[]): JsonObject {
  return { type: 'object', properties, required, additionalProperties: false };
}

/** One JSON Schema, as a client has it: after its trip through text. */
function schemaOf({ schemas }: Held, side: Side): JsonObject {
  if (side.of === 'one') {
    // A schema that is only a reference says no type of its own, and MCP wants one said.
    return sent({ type: 'object', ...given(alone(schemas, ...side.address)) });
  }
  const { properties, $defs } = given(together(schemas, side.addresses));
  return sent({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...shut(properties, side.required),
    $defs,
  });
}

function sent(value: object): JsonObject {
  return objectIn(JSON.parse(JSON.stringify(value)));
}

interface Made {
  readonly document: Held;
  readonly operation: string;
  readonly input: Side;
  readonly output: Side;
  /** What the raw document says of the same two, put together without the model. */
  readonly raw: { readonly input: unknown; readonly output: unknown };
}

/** An operation of the raw document, and the schema of its answer. */
function rawOf({ raw }: Held, path: string, method: string) {
  const operation = objectIn(raw, 'paths', path, method);
  const content = objectIn(operation, 'responses', '200', 'content', JSON_TYPE);
  return { operation, output: content['schema'] };
}

function rawParameters({ parameters }: JsonObject): JsonObject {
  if (!Array.isArray(parameters)) {
    throw new TypeError('the operation has no parameters');
  }
  const each = parameters.map((one: unknown) => objectIn(one));
  return shut(
    Object.fromEntries(each.map(({ name, schema }) => [String(name), schema])),
    each.filter(({ required }) => required === true).map(({ name }) => String(name)),
  );
}

const COMPARE = 'compareUnits';
const FIND = 'findUnit';
const CHECK = 'getLessonsPostCheckRestrictedLessons';
const ASSETS = 'getAssetsGetSubjectAssets';

const RAW_COMPARE = rawOf(IN_SMALL, '/units/compare', 'get');
const RAW_FIND = rawOf(IN_SMALL, '/units/find', 'get');
const RAW_CHECK = rawOf(IN_OAK, '/lessons/check-restricted', 'post');
const RAW_ASSETS = rawOf(IN_OAK, '/key-stages/{keyStage}/subject/{subject}/assets', 'get');

const SHARED: Made = {
  document: IN_SMALL,
  operation: COMPARE,
  input: parametersOf(IN_SMALL, COMPARE),
  output: { of: 'one', address: answer(COMPARE) },
  raw: { input: rawParameters(RAW_COMPARE.operation), output: RAW_COMPARE.output },
};
const BODY: Made = {
  document: IN_OAK,
  operation: CHECK,
  input: { of: 'one', address: ['operations', CHECK, 'bodies', JSON_TYPE] },
  output: { of: 'one', address: answer(CHECK) },
  raw: {
    input: objectIn(RAW_CHECK.operation, 'requestBody', 'content', JSON_TYPE)['schema'],
    output: RAW_CHECK.output,
  },
};
const ARRAY: Made = {
  document: IN_OAK,
  operation: ASSETS,
  input: parametersOf(IN_OAK, ASSETS),
  output: wrapped(answer(ASSETS)),
  raw: {
    input: rawParameters(RAW_ASSETS.operation),
    output: shut({ result: RAW_ASSETS.output }, ['result']),
  },
};

const MADE = [
  ['parameters that share a named schema', SHARED],
  ['a body', BODY],
  ['an answer that is an array', ARRAY],
] as const;

const SIDES = ['input', 'output'] as const;

/** A tool's definition. All it takes from outside the model is the hint. */
function toolOf({ document, operation, input, output }: Made) {
  const { name, summary, description } = operationOf(document, operation).is;
  return {
    name,
    title: summary,
    description,
    inputSchema: schemaOf(document, input),
    outputSchema: schemaOf(document, output),
    annotations: { readOnlyHint: true },
  };
}

//#endregion
//#region the judges

type Decide = (value: unknown) => boolean;

function by2020(schema: JsonObject): Decide {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, ownProperties: true });
  addFormats.default(ajv);
  const validate = ajv.compile(schema);
  return (value) => validate(value);
}

/** The SDK's server converts Zod to draft 7. */
function byDraft7(schema: object): Decide {
  const ajv = new Ajv({ strict: true, strictTypes: false, ownProperties: true });
  addFormats.default(ajv);
  const validate = ajv.compile(schema);
  return (value) => validate(value);
}

/** The samples a decision gets wrong, by Ajv's reading of the raw schema. */
function wrong({ document, raw }: Made, side: (typeof SIDES)[number], decide: Decide) {
  const { samples } = judge(raw[side], objectIn(document.raw, 'components', 'schemas'));
  return samples.filter(({ value, accepted }) => decide(value) !== accepted);
}

/** Every key of a value and of all it holds. */
function keysIn(value: unknown): readonly string[] {
  return typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, member]: [string, unknown]) => [key, ...keysIn(member)])
    : [];
}

//#endregion

describe.each(MADE)('a tool from an operation with %s', (_, made) => {
  const tool = toolOf(made);

  it('is a tool by the SDK’s schema, with nothing lost', () => {
    expect(ToolSchema.parse(tool)).toEqual(tool);
  });

  it.each(SIDES)('has an %s schema that stands alone and decides as Ajv by the raw', (side) => {
    const schema = tool[`${side}Schema`];
    const below = keysIn(Object.values(schema));

    expect(schema['type']).toBe('object');
    expect(below).not.toContain('$defs');
    expect(wrong(made, side, by2020(schema))).toEqual([]);
  });
});

describe('the definitions of a tool whose parameters share a schema', () => {
  it('are each there once, at the root of the schema that uses them', () => {
    const { inputSchema, outputSchema } = toolOf(SHARED);

    expect(inputSchema['properties']).toEqual({
      first: { $ref: '#/$defs/unit' },
      second: { $ref: '#/$defs/unit' },
    });
    expect(Object.keys(objectIn(inputSchema, '$defs'))).toEqual(['unit']);
    expect(Object.keys(objectIn(outputSchema, '$defs'))).toEqual(['comparison', 'unit']);
  });
});

describe('a break', () => {
  it('that loses a definition leaves a schema that does not compile', () => {
    const { outputSchema } = toolOf(SHARED);
    const { comparison } = objectIn(outputSchema, '$defs');

    expect(() => by2020({ ...outputSchema, $defs: { comparison } })).toThrow('#/$defs/unit');
  });

  it('that leaves an array unwrapped is no tool', () => {
    const output = { of: 'one', address: answer(ASSETS) } as const;
    const { error } = ToolSchema.safeParse(toolOf({ ...ARRAY, output }));

    expect(error?.issues.map(({ path }) => path)).toEqual([['outputSchema', 'type']]);
  });

  it('that makes a required parameter optional decides a sample wrongly', () => {
    const { inputSchema } = toolOf(ARRAY);
    const schema = { ...inputSchema, required: ['keyStage'] };

    expect(inputSchema['required']).toEqual(['keyStage', 'subject']);
    expect(wrong(ARRAY, 'input', by2020(schema)).map(({ accepted }) => accepted)).toContain(false);
  });
});

//#region Zod, by the SDK

function zodAt({ module }: Held, address: Address): z.ZodType {
  const found = address.reduce<unknown>(
    (at, key) => new Map<string, unknown>(Object.entries(Object(at))).get(key),
    module,
  );
  if (!(found instanceof z.ZodType)) {
    throw new TypeError('no schema is at this address', { cause: address });
  }
  return found;
}

/** The same schema as `schemaOf`, put together from the Zod module's own exports. */
function zodOf(document: Held, side: Side): z.ZodType {
  if (side.of === 'one') {
    return zodAt(document, side.address);
  }
  const fields = [...side.addresses].map(([name, address]) => {
    const schema = zodAt(document, address);
    return [name, side.required.includes(name) ? schema : schema.optional()] as const;
  });
  return z.strictObject(Object.fromEntries(fields));
}

/** A tool as an SDK client lists it from an SDK server that was given its Zod schemas. */
async function listed({ document, operation, input, output }: Made) {
  const server = new McpServer({ name: 'server', version: '1' });
  const schemas = { inputSchema: zodOf(document, input), outputSchema: zodOf(document, output) };
  server.registerTool(operation, schemas, () => ({ content: [] }));
  const client = new Client({ name: 'client', version: '1' });
  const [near, far] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(far), client.connect(near)]);
  const { tools } = await client.listTools();
  await client.close();
  const [tool] = tools;
  if (tool === undefined) {
    throw new Error('the server lists no tool');
  }
  return tool;
}

//#endregion

describe('the Zod schemas of a tool, as the SDK converts them', () => {
  it.each(MADE)('decide as Ajv does by the raw: an operation with %s', async (_, made) => {
    const { inputSchema, outputSchema } = await listed(made);

    expect(inputSchema['$schema']).toBe('http://json-schema.org/draft-07/schema#');
    expect(wrong(made, 'input', byDraft7(inputSchema))).toEqual([]);
    expect(wrong(made, 'output', byDraft7(objectIn(outputSchema)))).toEqual([]);
  });

  // A limit of the SDK: it takes a Zod object at the root, and drops any other without a word.
  it('are dropped where the root is a choice of objects, which MCP allows', async () => {
    const output = { of: 'one', address: answer(FIND) } as const;
    const found = { ...SHARED, output, raw: { ...SHARED.raw, output: RAW_FIND.output } };
    const { outputSchema } = ToolSchema.parse(toolOf(found));

    expect(wrong(found, 'output', by2020(objectIn(outputSchema)))).toEqual([]);
    expect(await listed(found)).not.toHaveProperty('outputSchema');
    expect(await listed({ ...found, output: wrapped(answer(FIND)) })).toHaveProperty(
      'outputSchema.properties.result.oneOf',
    );
  });
});

//#region the place of each part

type Place =
  /** The model holds it of an operation, under this field. */
  | { readonly held: 'name' | 'summary' | 'description' }
  /** The model holds its schemas. Its root, names and wrapping are the caller's. */
  | { readonly held: 'schemas' }
  /** The model has no place for it. */
  | { readonly none: string };

/**
 * Where each part of a tool's definition comes from. A part with no place is a finding.
 *
 * A field no format defines (`x-`) is not a part of a tool. Those on an operation and on a
 * parameter have a place, `extensions`. One inside a schema has none.
 */
const PLACES: Readonly<Record<string, Place>> = {
  name: { held: 'name' },
  title: { held: 'summary' },
  description: { held: 'description' },
  inputSchema: { held: 'schemas' },
  outputSchema: { held: 'schemas' },
  icons: { none: 'supplied by the caller' },
  annotations: { none: 'supplied by the caller: an HTTP method suggests a hint and is not one' },
  execution: { none: 'supplied by the caller' },
  _meta: { none: 'supplied by the caller' },
};

//#endregion

describe('the place of each part of a tool’s definition', () => {
  it('is said for every part the SDK’s schema has', () => {
    expect(new Set(Object.keys(PLACES))).toEqual(new Set(Object.keys(ToolSchema.shape)));
    expect(Object.keys(ToolAnnotationsSchema.shape)).toEqual([
      'title',
      'readOnlyHint',
      'destructiveHint',
      'idempotentHint',
      'openWorldHint',
    ]);
  });

  it('is the operation for its three texts, as the raw document has them', () => {
    const { name, title, description } = toolOf(BODY);
    const { operation } = RAW_CHECK;

    expect({ name, title, description }).toEqual({
      name: operation['operationId'],
      title: operation['summary'],
      description: operation['description'],
    });
  });
});
