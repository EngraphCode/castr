/**
 * What a written Zod module holds, read back as JSON Schema and set beside the document.
 *
 * Zod's own converter stands in for a reader Castr does not have. It is given `io: 'input'`:
 * in its output mode an object that strips unknown keys is written closed, as a strict one
 * is, so a lost closing could not be seen.
 *
 * Nothing here changes either side before they are compared. The converter's `$schema` and
 * `$id` are put aside for Ajv alone, which would resolve references against them.
 */

import { rmSync } from 'node:fs';

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import * as z from 'zod';

import type { JsonValue } from '../../../refusals/judge.js';
import { folderOf, loadFrom } from '../write/zod/by-hand.js';

import { judge } from './samples.js';
import type { Judge } from './samples.js';

type Members = ReadonlyMap<string, JsonValue>;
type Steps = readonly string[];

/** An outermost schema's address in a written module, and the schema found for it, if any. */
interface Addressed<T = JsonValue | undefined> {
  readonly address: Steps;
  readonly schema: T;
}

/** The members of an object or the items of an array, and none of any other value. */
export function membersOf(value: JsonValue | undefined): Members {
  return new Map(typeof value === 'object' && value !== null ? Object.entries(value) : []);
}

function at(value: JsonValue | undefined, ...keys: Steps): JsonValue | undefined {
  return keys.reduce((found, key) => membersOf(found).get(key), value);
}

//#region the document

function contentOf(holder: JsonValue, ...address: Steps): readonly Addressed[] {
  return [...membersOf(at(holder, 'content'))].map(([media, one]) => ({
    address: [...address, media],
    schema: at(one, 'schema'),
  }));
}

function operationSchemas(operation: JsonValue, ...place: Steps): readonly Addressed[] {
  const parameters = [...membersOf(at(operation, 'parameters')).values()].map((one) => ({
    address: ['parameters', ...place, String(at(one, 'in')), String(at(one, 'name'))],
    schema: at(one, 'schema'),
  }));
  const responses = [...membersOf(at(operation, 'responses'))].flatMap(([status, response]) => [
    ...[...membersOf(at(response, 'headers'))].map(([name, header]) => ({
      address: ['headers', ...place, status, name],
      schema: at(header, 'schema'),
    })),
    ...contentOf(response, 'responses', ...place, status),
  ]);
  const body = at(operation, 'requestBody');
  return [
    ...parameters,
    ...(body === undefined ? [] : contentOf(body, 'bodies', ...place)),
    ...responses,
  ];
}

/**
 * Every outermost schema of a raw document, at its address in the written module. It knows
 * a document whose operations state their own parameters and refer to no shared part.
 */
export function schemasOf(document: JsonValue): readonly Addressed<JsonValue>[] {
  const components = [...membersOf(at(document, 'components', 'schemas'))].map(
    ([name, schema]): Addressed => ({ address: ['components', name], schema }),
  );
  const operations = [...membersOf(at(document, 'paths'))].flatMap(([path, item]) =>
    [...membersOf(item)].flatMap(([method, one]) => operationSchemas(one, path, method)),
  );
  return [...components, ...operations].map(({ address, schema }) => {
    if (schema === undefined) {
      throw new Error('a part of the document states no schema', { cause: address });
    }
    return { address, schema };
  });
}

//#endregion
//#region the written module

/** Holds every schema that is no component, so that a reference to a component returns as one. */
const HOLDER = 'the schemas that have no name';

function entriesOf(value: unknown): ReadonlyMap<string, unknown> {
  return new Map<string, unknown>(
    typeof value === 'object' && value !== null ? Object.entries(value) : [],
  );
}

function zodAt(module: unknown, address: Steps): z.ZodType | undefined {
  const found = address.reduce<unknown>((value, key) => entriesOf(value).get(key), module);
  return found instanceof z.ZodType ? found : undefined;
}

async function load(text: string): Promise<unknown> {
  const folder = folderOf({ 'module.mjs': text });
  try {
    return await loadFrom(folder, 'module.mjs');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/**
 * What stands in a written module at each of these addresses, as Zod's converter gives it.
 * A component has the name its registry gives it, and no other name is known.
 */
export async function schemasFrom(
  text: string,
  addresses: readonly Steps[],
): Promise<readonly Addressed[]> {
  const module = await load(text);
  const named = z.registry<{ id: string }>();
  for (const name of entriesOf(entriesOf(module).get('components')).keys()) {
    const schema = zodAt(module, ['components', name]);
    if (schema !== undefined) {
      named.add(schema, { id: name });
    }
  }
  const unnamed = addresses.flatMap((address) => {
    const schema = address[0] === 'components' ? undefined : zodAt(module, address);
    return schema === undefined ? [] : [[JSON.stringify(address), schema] as const];
  });
  named.add(z.strictObject(Object.fromEntries(unnamed)), { id: HOLDER });
  const { schemas } = z.toJSONSchema(named, {
    io: 'input',
    uri: (name) => `#/components/schemas/${name}`,
  });
  const converted: JsonValue = JSON.parse(JSON.stringify(schemas));
  return addresses.map((address) => ({
    address,
    schema:
      address[0] === 'components'
        ? at(converted, ...address.slice(1))
        : at(converted, HOLDER, 'properties', JSON.stringify(address)),
  }));
}

//#endregion
//#region the two compared

export interface Difference {
  /** The address of the schema, and the keys and indexes within it. */
  readonly at: Steps;
  /** The last of those. */
  readonly key: string;
  readonly stated: JsonValue | undefined;
  readonly returned: JsonValue | undefined;
  /** What holds that key on each side. */
  readonly from: Members;
  readonly to: Members;
}

function within(place: Steps, stated: JsonValue, returned: JsonValue): readonly Difference[] {
  const from = membersOf(stated);
  const to = membersOf(returned);
  return [...new Set([...from.keys(), ...to.keys()])].flatMap((key) =>
    between({
      at: [...place, key],
      key,
      stated: from.get(key),
      returned: to.get(key),
      from,
      to,
    }),
  );
}

function between(pair: Difference): readonly Difference[] {
  const { stated, returned } = pair;
  const bothHold =
    typeof stated === 'object' &&
    typeof returned === 'object' &&
    stated !== null &&
    returned !== null &&
    Array.isArray(stated) === Array.isArray(returned);
  if (bothHold) {
    return within(pair.at, stated, returned);
  }
  return stated === returned ? [] : [pair];
}

/** Every place where what returned is not what the document states. Only key order is free. */
export function differences(
  stated: readonly Addressed[],
  returned: readonly Addressed[],
): readonly Difference[] {
  return stated.flatMap(({ address, schema }, index) =>
    between({
      at: address,
      key: address.at(-1) ?? '',
      stated: schema,
      returned: returned[index]?.schema,
      from: new Map(),
      to: new Map(),
    }),
  );
}

/** The samples of one raw schema, each with what Ajv decides of it once the judge has closed it. */
type Judged = Addressed<Judge['samples']>;

function namedIn<T>(all: readonly Addressed<T>[]): Record<string, T> {
  return Object.fromEntries(
    all.flatMap(({ address: [registry, name = ''], schema }) =>
      registry === 'components' ? [[name, schema]] : [],
    ),
  );
}

/** Samples every raw schema. It is the slow half, and is the same whatever was written. */
export function judged(stated: readonly Addressed<JsonValue>[]): readonly Judged[] {
  const components = namedIn(stated);
  return stated.map(({ address, schema }) => ({
    address,
    schema: judge(schema, components).samples,
  }));
}

function withoutResource(schema: JsonValue | undefined): Record<string, JsonValue> {
  return Object.fromEntries(
    [...membersOf(schema)].filter(([key]) => key !== '$schema' && key !== '$id'),
  );
}

/** Every sample that Ajv does not decide by what returned as it does by the document. */
export function disagreements(
  samples: readonly Judged[],
  returned: readonly Addressed[],
): readonly Addressed<unknown>[] {
  const components = {
    schemas: Object.fromEntries(
      Object.entries(namedIn(returned)).map(([name, one]) => [name, withoutResource(one)]),
    ),
  };
  return samples.flatMap(({ address, schema }, index) => {
    const ajv = new Ajv2020({ strict: false, ownProperties: true });
    addFormats.default(ajv);
    const accepts = ajv.compile({ ...withoutResource(returned[index]?.schema), components });
    return schema
      .filter(({ value, accepted }) => accepts(value) !== accepted)
      .map(({ value }) => ({ address, schema: value }));
  });
}

//#endregion
