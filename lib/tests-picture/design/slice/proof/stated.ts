/**
 * What the raw text of a document states, found without Castr: its outermost schemas, each
 * at the address it should be written at, and the objects in a schema that state no policy
 * for unknown keys.
 *
 * It walks parsed JSON and imports neither the model, nor a reader, nor a writer, so a
 * schema the reader lost is still found here. It throws on a part held by reference,
 * because passing over one would leave schemas out of the count.
 */

import { isJsonObject, membersOf } from '../../../rows/json.js';
import type { JsonObject } from '../../../rows/json.js';

/** The keys that lead to something in a document. */
type Keys = readonly string[];

/** One outermost schema of a document. */
export interface StatedSchema {
  readonly kind: 'component' | 'parameter' | 'body' | 'response' | 'header';
  /** Its address in what is written, the registry first. */
  readonly address: Keys;
  readonly schema: JsonObject;
}

/** An object that states no policy, by the keys that lead to it from its outermost schema. */
interface Unstated {
  readonly keys: Keys;
  readonly schema: JsonObject;
}

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
const POLICIES = ['additionalProperties', 'unevaluatedProperties'];
/** The keywords that hold one schema, a list of them, and schemas by name. */
const ONE = ['items', ...POLICIES];
const SEVERAL = ['oneOf', 'anyOf'];
const BY_NAME = ['properties'];

function objectAt(holder: JsonObject, key: string): JsonObject {
  const value = holder[key];
  if (!isJsonObject(value) || '$ref' in value) {
    throw new Error(`\`${key}\` is no object, or is held by reference`);
  }
  return value;
}

/** The members of an object, each an object too. None where it is not there. */
function partsOf(holder: JsonObject, key: string): readonly (readonly [string, JsonObject])[] {
  const value = holder[key];
  if (value === undefined) {
    return [];
  }
  const parts = Array.isArray(value) ? { ...value } : objectAt(holder, key);
  return Object.keys(parts).map((name) => [name, objectAt(parts, name)]);
}

function schemaOf(kind: StatedSchema['kind'], holder: JsonObject, address: Keys): StatedSchema {
  const { schema } = holder;
  if (!isJsonObject(schema)) {
    throw new Error('a part has no schema', { cause: address });
  }
  return { kind, address, schema };
}

function contentOf(
  kind: StatedSchema['kind'],
  holder: JsonObject,
  address: Keys,
): readonly StatedSchema[] {
  return partsOf(holder, 'content').map(([media, one]) => schemaOf(kind, one, [...address, media]));
}

function parametersOf(operation: JsonObject, place: Keys): readonly StatedSchema[] {
  return partsOf(operation, 'parameters').map(([, one]) =>
    schemaOf('parameter', one, ['parameters', ...place, String(one['in']), String(one['name'])]),
  );
}

function responsesOf(operation: JsonObject, place: Keys): readonly StatedSchema[] {
  return partsOf(operation, 'responses').flatMap(([status, response]) => {
    return [
      ...contentOf('response', response, ['responses', ...place, status]),
      ...partsOf(response, 'headers').map(([header, one]) =>
        schemaOf('header', one, ['headers', ...place, status, header]),
      ),
    ];
  });
}

/** The schemas of an operation, which is addressed by its path and then its method. */
function operationOf(operation: JsonObject, place: Keys): readonly StatedSchema[] {
  const body =
    operation['requestBody'] === undefined
      ? []
      : contentOf('body', objectAt(operation, 'requestBody'), ['bodies', ...place]);
  return [...parametersOf(operation, place), ...body, ...responsesOf(operation, place)];
}

/** Every outermost schema of a document, from its parsed text. */
export function statedSchemas(document: JsonObject): readonly StatedSchema[] {
  return [
    ...partsOf(objectAt(document, 'components'), 'schemas').map(([name, schema]): StatedSchema => ({
      kind: 'component',
      address: ['components', name],
      schema,
    })),
    ...partsOf(document, 'paths').flatMap(([path, item]) =>
      membersOf(item).flatMap(([method]) => {
        if (!METHODS.includes(method)) {
          throw new Error(`a path states \`${method}\`, which is not walked`);
        }
        return operationOf(objectAt(item, method), [path, method]);
      }),
    ),
  ];
}

/** Every schema in a schema, itself first. Examples and stated values are not entered. */
export function schemasIn(schema: JsonObject, keys: Keys = []): readonly Unstated[] {
  const inside = membersOf(schema).flatMap(([keyword, value]): readonly Unstated[] => {
    if (ONE.includes(keyword) && isJsonObject(value)) {
      return schemasIn(value, [...keys, keyword]);
    }
    const parts = SEVERAL.includes(keyword) && Array.isArray(value) ? { ...value } : value;
    return [...SEVERAL, ...BY_NAME].includes(keyword) && isJsonObject(parts)
      ? membersOf(parts).flatMap(([name, one]) =>
          isJsonObject(one) ? schemasIn(one, [...keys, keyword, name]) : [],
        )
      : [];
  });
  return [{ keys, schema }, ...inside];
}

function describesAnObject({ type }: JsonObject): boolean {
  return type === 'object' || (Array.isArray(type) && type.includes('object'));
}

/** The objects in a schema that state no policy for unknown keys. */
export function unstatedIn(schema: JsonObject): readonly Unstated[] {
  return schemasIn(schema).filter(
    (one) => describesAnObject(one.schema) && !POLICIES.some((policy) => policy in one.schema),
  );
}
