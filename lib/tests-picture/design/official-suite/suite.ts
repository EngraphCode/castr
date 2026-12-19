/**
 * JSON Schema's official tests for Draft 2020-12, read from the pinned copy, and what the model
 * answers to each.
 */

import { readFileSync } from 'node:fs';

import { isJsonValue } from '../../refusals/judge.js';
import type { JsonValue } from '../../refusals/judge.js';
import { isJsonObject } from '../../rows/json.js';
import { loadDefinition, readPins } from '../../rows/definitions.js';

import { asStated } from '../evaluate.js';
import type { Model, Shape } from '../model.js';

import { isFor } from './compatibility.js';
import { modelOf } from './converter.js';
import { entriesIn, isObject, listIn, own, textIn } from './members.js';
import type { JsonObject } from './members.js';
import { Resources } from './resources.js';

const SUITE = new URL(
  '../../../tests-transforms/__fixtures__/json-schema-test-suite/',
  import.meta.url,
);
const DRAFT = 2020n;
const META_SCHEMAS = 'https://json-schema.org/draft/2020-12/';
/** The address of a schema that has none of its own. A test refers to it by `#` alone. */
const UNNAMED = 'urn:official-suite:schema';

/** One test, by the file it is in, the case it is of and its own description. */
export interface TestName {
  readonly file: string;
  readonly of: string;
  readonly test: string;
}

export interface Answered extends TestName {
  readonly wanted: boolean;
  /** Whether the value is accepted, or why there is no answer. */
  readonly answer: boolean | { readonly none: string };
  /** The same, asked of the canonical form. */
  readonly canonical: boolean | { readonly none: string };
}

function parsed(file: string): JsonObject {
  const value: unknown = JSON.parse(readFileSync(new URL(file, SUITE), 'utf8'));
  if (!isJsonValue(value) || !isObject(value)) {
    throw new TypeError(`${file} does not hold a JSON object`);
  }
  return value;
}

/** The pinned files, as the pin record names them. */
export function suiteFiles(): readonly string[] {
  return (listIn(parsed('provenance.json'), 'documents') ?? []).map((document) =>
    needed(isObject(document) ? textIn(document, 'file') : undefined, 'the name of a file'),
  );
}

function needed<Value>(value: Value | undefined, what: string): Value {
  if (value === undefined) {
    throw new Error(`an official test is without ${what}`);
  }
  return value;
}

function objectsIn(holder: JsonObject, key: string): readonly JsonObject[] {
  return needed(listIn(holder, key), key).filter(isObject);
}

/** The meta-schemas of the draft, from the copies of them pinned here. */
const metaSchemas = readPins()
  .filter(({ id }) => id.startsWith(META_SCHEMAS))
  .map(({ id, file }) => {
    const { schema } = loadDefinition(file);
    if (!isJsonObject(schema) || !isJsonValue(schema)) {
      throw new TypeError(`${file} is not JSON`);
    }
    return [id, schema] as const;
  });

/** The model of a schema, which may refer to the draft's meta-schemas and to these others. */
export function modelOfSchema(
  schema: JsonValue,
  others: readonly (readonly [string, JsonValue])[] = [],
): Model {
  const resources = new Resources();
  for (const [address, other] of [...others, ...metaSchemas]) {
    resources.add(address, other);
  }
  resources.add(UNNAMED, schema);
  return modelOf(resources, UNNAMED);
}

/** The same model, with a change to the shape of each definition. */
export function withEachShape(model: Model, change: (shape: Shape) => Shape): Model {
  return {
    ...model,
    definitions: model.definitions.map((definition) => ({
      ...definition,
      shape: change(definition.shape),
    })),
  };
}

function asked(model: Model, value: JsonValue): Answered['answer'] {
  try {
    return asStated(model, { present: true, value }).accepted;
  } catch (thrown: unknown) {
    if (!(thrown instanceof Error)) {
      throw thrown;
    }
    return { none: thrown.message };
  }
}

/**
 * Every test of a file that is for the draft, with its answers. The canonical form is for a test
 * to ask for, so the test gives it.
 */
export function answersIn(file: string, canonical: (shape: Shape) => Shape): readonly Answered[] {
  const cases = objectsIn(parsed(file), 'tests').filter((one) =>
    isFor(DRAFT, textIn(one, 'compatibility')),
  );
  return cases.flatMap((one) => {
    const of = needed(textIn(one, 'description'), 'a description');
    const model = modelOfSchema(
      needed(own(one, 'schema'), 'a schema'),
      entriesIn(one, 'externalSchemas'),
    );
    const inOneForm = withEachShape(model, canonical);
    return objectsIn(one, 'tests').map((test): Answered => {
      const data = needed(own(test, 'data'), 'data');
      return {
        file,
        of,
        test: needed(textIn(test, 'description'), 'a description'),
        wanted: needed(own(test, 'valid'), 'an answer') === true,
        answer: asked(model, data),
        canonical: asked(inOneForm, data),
      };
    });
  });
}

export function passes({ wanted, answer, canonical: inOneForm }: Answered): boolean {
  return answer === wanted && inOneForm === wanted;
}
