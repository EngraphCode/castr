/**
 * Every schema of Oak's document decides every sample as Ajv decides it by the raw document,
 * both as a written Zod module and as written JSON Schema (SPEC-G-4).
 *
 * The schemas to prove are counted in the raw text (`proof/stated.ts`) and never in what
 * was read, so one the reader lost fails here. The samples are the judge's, which throws
 * where a schema has none accepted or none refused.
 *
 * Decisions alone do not tell apart two schemas that decide alike. Oak's three named
 * schemas do, so one of them written under the name of another is not seen here; the last
 * of these tests holds that limit.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {
  factory,
  isCallExpression,
  isObjectLiteralExpression,
  isPropertyAccessExpression,
  isStringLiteral,
} from 'typescript';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { isJsonObject } from '../../rows/json.js';
import type { JsonObject } from '../../rows/json.js';
import { at, named } from '../build.js';
import { exact } from '../exact.js';
import type { ByKind, Shape } from '../model.js';
import { definitionAt, faultsIn } from '../root.js';
import type { Definitions, Kind, Root, UseOf } from '../root.js';

import { closeObjects } from './close.js';
import { broken, load } from './proof/agree.js';
import type { Change } from './proof/agree.js';
import { judge } from './proof/samples.js';
import { schemasIn, statedSchemas, unstatedIn } from './proof/stated.js';
import type { StatedSchema } from './proof/stated.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './read/source.js';
import { alone, writeJsonSchemas } from './write/json-schema/document.js';
import { writeZodModule } from './write/zod/module.js';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

const TEXT = readFileSync(
  join(
    import.meta.dirname,
    '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
  ),
  'utf8',
);

//#region what the raw text states

function objectIn(value: unknown): JsonObject {
  if (!isJsonObject(value)) {
    throw new TypeError('not a JSON object');
  }
  return value;
}

const RAW = objectIn(JSON.parse(TEXT));
const COMPONENTS = objectIn(objectIn(RAW['components'])['schemas']);
const STATED = statedSchemas(RAW);

/** A stated schema, what Ajv decides by it, and the samples to decide. */
const JUDGED = STATED.map((stated) => {
  const { accepts, samples } = judge(stated.schema, COMPONENTS);
  return { stated, accepts, samples };
});

/** Every object in the document held under a key named `schema`, outermost only. */
function underSchema(value: unknown): readonly unknown[] {
  return typeof value === 'object' && value !== null
    ? Object.entries(value).flatMap(([key, member]: [string, unknown]) =>
        key === 'schema' ? [member] : underSchema(member),
      )
    : [];
}

//#endregion
//#region what Castr writes

const SOURCE = given(readText(TEXT, 'json'));
const CLOSED = given(closeObjects(given(readDocument(SOURCE, (node) => readSchema(node, SOURCE)))));

/** What a written schema makes of a value. `returned` is what it gives back. */
type Decide = (value: unknown) => { readonly accepted: boolean; readonly returned: unknown };
type Output = (address: readonly string[]) => Decide;

/** The Zod module of a root, with its text changed where a test breaks it. */
async function zodOf(root: Root, change?: (text: string) => string): Promise<Output> {
  const text = given(writeZodModule(root));
  const module = await load(change === undefined ? text : change(text));
  return (address) => {
    let found = module;
    for (const key of address) {
      found = new Map<string, unknown>(Object.entries(Object(found))).get(key);
    }
    if (!(found instanceof z.ZodType)) {
      throw new TypeError('no schema is at this address', { cause: address });
    }
    const schema = found;
    return (value) => {
      const { success, data } = schema.safeParse(value);
      return { accepted: success, returned: data };
    };
  };
}

/** The JSON Schemas of a root, each changed where a test breaks them. */
function jsonSchemaOf(
  root: Root,
  change: (schema: JsonObject, address: readonly string[]) => JsonObject = (schema) => schema,
): Output {
  const written = given(writeJsonSchemas(root));
  return (address) => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, ownProperties: true });
    addFormats.default(ajv);
    // As a consumer has it: after its trip through text.
    const text = JSON.stringify(alone(written, ...address));
    const validate = ajv.compile(change(objectIn(JSON.parse(text)), address));
    return (value) => ({ accepted: validate(value), returned: value });
  };
}

const OUTPUTS = [
  ['Zod', async (root: Root) => zodOf(root)],
  ['JSON Schema', (root: Root) => jsonSchemaOf(root)],
] as const;

//#endregion
//#region the proof

interface Decided {
  readonly stated: StatedSchema;
  readonly accepted: number;
  readonly refused: number;
  readonly disagreements: readonly unknown[];
}

/** Decides every sample of every stated schema. What is accepted must also come back as it was. */
function decideAll(output: Output): readonly Decided[] {
  return JUDGED.map(({ stated, samples }) => {
    const { address } = stated;
    const decide = output(address);
    const disagreements = samples.flatMap(({ value, accepted: byAjv }) => {
      const { accepted, returned } = decide(value);
      const agree = accepted === byAjv && (!accepted || isDeepStrictEqual(returned, value));
      return agree ? [] : [{ address, value, byAjv, accepted, returned }];
    });
    const accepted = samples.filter((sample) => sample.accepted).length;
    return { stated, accepted, refused: samples.length - accepted, disagreements };
  });
}

const KINDS = ['component', 'parameter', 'body', 'response', 'header'] as const;

function countsOf(decided: readonly Decided[], output: string): readonly object[] {
  const sum = (some: readonly Decided[], of: (one: Decided) => number): number =>
    some.reduce((total, one) => total + of(one), 0);
  return [...KINDS, 'all'].map((kind) => {
    const some = decided.filter(({ stated }) => kind === 'all' || stated.kind === kind);
    return {
      output,
      kind,
      schemas: some.length,
      accepted: sum(some, (one) => one.accepted),
      refused: sum(some, (one) => one.refused),
      disagreements: sum(some, (one) => one.disagreements.length),
    };
  });
}

/** The addresses at which an output disagrees with Ajv. */
function failing(decided: readonly Decided[]): readonly string[] {
  return decided
    .filter(({ disagreements }) => disagreements.length > 0)
    .map(({ stated }) => stated.address.join(' '));
}

//#endregion

describe('the schemas Oak’s document states', () => {
  it('are 206, and each is walked', () => {
    const each = [...underSchema(RAW), ...Object.values(COMPONENTS)];
    const walked = new Set<unknown>(STATED.map(({ schema }) => schema));

    expect(
      KINDS.map((kind) => [kind, STATED.filter((stated) => stated.kind === kind).length]),
    ).toEqual([
      ['component', 3],
      ['parameter', 77],
      ['body', 1],
      ['response', 124],
      ['header', 1],
    ]);
    expect(each.filter((schema) => !walked.has(schema))).toEqual([]);
    expect(new Set(each).size).toBe(206);
    expect(new Set(STATED.map(({ address }) => JSON.stringify(address))).size).toBe(206);
  });
});

describe.each(OUTPUTS)('%s written of Oak’s document', (name, outputOf) => {
  it('decides every sample as Ajv does by the raw document', async () => {
    const decided = decideAll(await outputOf(CLOSED.root));

    console.table(countsOf(decided, name));
    expect(faultsIn(CLOSED.root)).toEqual([]);
    expect(decided).toHaveLength(206);
    expect(decided.filter((one) => one.accepted === 0 || one.refused === 0)).toEqual([]);
    expect(decided.flatMap(({ disagreements }) => disagreements)).toEqual([]);
  });
});

describe('the choices of Oak’s document', () => {
  const choices = STATED.flatMap(({ schema }) => schemasIn(schema))
    .map(({ schema }) => schema['oneOf'])
    .filter((branches) => Array.isArray(branches));

  /** The constants an object must have, by key. */
  function constantsOf(branch: unknown): ReadonlyMap<string, unknown> {
    const { properties, required } = objectIn(branch);
    return new Map(
      Object.entries(objectIn(properties)).flatMap(([key, field]) => {
        const stated = objectIn(field);
        const isRequired = Array.isArray(required) && required.includes(key);
        return isRequired && 'const' in stated ? [[key, stated['const']] as const] : [];
      }),
    );
  }

  // Were a value in two branches of a `oneOf` possible, the samples would need to hold one.
  it('leave no value that two branches of a `oneOf` accept', () => {
    const together = choices.flatMap((branches) => {
      const constants = branches.map(constantsOf);
      return constants.flatMap((one, index) =>
        constants
          .slice(index + 1)
          .filter(
            (other) => ![...one].some(([key, is]) => other.has(key) && other.get(key) !== is),
          ),
      );
    });

    expect(choices).toHaveLength(16);
    expect(together).toEqual([]);
  });
});

describe('the closures Castr supplied', () => {
  const unstated = STATED.flatMap(({ address, schema }) =>
    unstatedIn(schema).map((one) => ({ address, ...one })),
  );
  const stated = unstated.filter(({ schema }) => {
    const branches = schema['oneOf'];
    return (
      Array.isArray(branches) &&
      branches.every((branch) => objectIn(branch)['additionalProperties'] === false)
    );
  });

  /** The address of a request body's content, by the definition that holds its shape. */
  function bodyAddresses(id: unknown): readonly (readonly string[])[] {
    return CLOSED.root.definitions.operation.flatMap(({ is }) =>
      (is.body ? targetOf(CLOSED.root, 'body', is.body).is.content : [])
        .filter(({ media }) => isDeepStrictEqual(targetOf(CLOSED.root, 'media', media).id, id))
        .map(({ text }) => ['bodies', is.name ?? '', text]),
    );
  }

  it('are those the raw text needs: of 17 objects with no policy, 16 stand as they are', () => {
    const needed = unstated.filter((one) => !stated.includes(one));

    expect(unstated).toHaveLength(17);
    expect(stated).toHaveLength(16);
    expect(
      CLOSED.places.map(({ definition, steps }) => ({
        addresses: bodyAddresses(definition),
        steps,
      })),
    ).toEqual(needed.map(({ address, keys }) => ({ addresses: [address], steps: keys })));
    expect(needed).toHaveLength(1);
  });
});

/**
 * The known limit of `uri` (SPEC-P-8), which `scalar.e2e.test.ts` lists: at each address in
 * Oak's document Zod differs from Ajv on these texts, and the written JSON Schema does not.
 */
describe('the known limit of `uri`, at each of the 5 places Oak’s document has one', () => {
  const ADDRESS = 'https://example.org/a?b=c';

  /** A copy of a value for each place that holds the judge's address, with a text there. */
  function withText(value: unknown, text: string): readonly unknown[] {
    if (value === ADDRESS) {
      return [text];
    }
    if (Array.isArray(value)) {
      return value.flatMap((item: unknown, index) =>
        withText(item, text).map((other) =>
          value.map((one: unknown, at) => (at === index ? other : one)),
        ),
      );
    }
    return isJsonObject(value)
      ? Object.entries(value).flatMap(([key, member]) =>
          withText(member, text).map((other) => ({ ...value, [key]: other })),
        )
      : [];
  }

  it.each([
    ['a space', 'https://example.org/a b', false, true],
    ['a letter outside ASCII', 'https://example.org/\u00e9', false, true],
    ['braces', 'https://example.org/{id}', false, true],
    ['a broken escape', 'https://example.org/%zz', false, true],
    ['no host', 'http://', true, false],
    ['a port too great', 'http://example.org:99999/', true, false],
  ])('%s', async (_what, text, byAjv, byZod) => {
    const [zod, jsonSchema] = [await zodOf(CLOSED.root), jsonSchemaOf(CLOSED.root)];
    const decisions = JUDGED.flatMap(({ stated: { address }, accepts, samples }) => {
      // The judge's first sample is its good one, which has every key.
      const [good] = samples;
      return withText(good?.value, text).map((value) => [
        accepts(value),
        zod(address)(value).accepted,
        jsonSchema(address)(value).accepted,
      ]);
    });

    expect(decisions).toEqual(Array.from({ length: 5 }, () => [byAjv, byZod, byAjv]));
  });
});

//#region breaks

function targetOf<K extends Kind>(root: Root, kind: K, { edge }: UseOf<K>): Definitions[K][number] {
  const { target } = edge;
  const found = target.state === 'resolved' ? definitionAt(root, kind, target.to) : undefined;
  if (found === undefined) {
    throw new Error(`the root holds no such ${kind}`);
  }
  return found;
}

/** A shape with what it says of each kind of value changed. */
function kindsChanged(shape: Shape, change: (kinds: ByKind) => ByKind): Shape {
  switch (shape.kind) {
    case 'by-kind':
      return { ...shape, kinds: change(shape.kinds) };
    case 'said':
    case 'absent-becomes':
      return { ...shape, of: kindsChanged(shape.of, change) };
    default:
      throw new Error(`the break knows no ${shape.kind}`);
  }
}

function withDefinitions(root: Root, changed: Partial<Definitions>): Root {
  return { ...root, definitions: { ...root.definitions, ...changed } };
}

/** Where the one request body holds its shape, which is where the one closure is supplied. */
const BODY = CLOSED.places[0]?.definition;

/** Opens the written object that has this key and no other. The writers refuse an open one. */
function openedWhere(key: string): Change {
  return (node) => {
    if (!isCallExpression(node) || !isPropertyAccessExpression(node.expression)) {
      return undefined;
    }
    const [shape] = node.arguments;
    const isIt =
      node.expression.name.text === 'strictObject' &&
      shape !== undefined &&
      isObjectLiteralExpression(shape) &&
      shape.properties.length === 1 &&
      shape.properties.every(
        ({ name }) => name !== undefined && isStringLiteral(name) && name.text === key,
      );
    return isIt
      ? factory.createCallExpression(
          factory.createPropertyAccessExpression(node.expression.expression, 'looseObject'),
          undefined,
          node.arguments,
        )
      : undefined;
  };
}

const LIMITED = STATED.find(({ schema }) => schema['maximum'] === 300);

/** The first `maximum` the document states, moved from 300. */
function maximumMoved(to: bigint): (root: Root) => Root {
  return (root) => {
    const [, operation, , name] = LIMITED?.address ?? [];
    const used = root.definitions.operation
      .filter(({ is }) => is.name === operation)
      .flatMap(({ is }) => is.parameters.map((use) => targetOf(root, 'parameter', use)))
      .find(({ is }) => is.name === name);
    const parameter = root.definitions.parameter.map((one) => {
      const { carried } = one.is;
      return carried.by !== 'shape' || one !== used
        ? one
        : {
            ...one,
            is: {
              ...one.is,
              carried: {
                ...carried,
                shape: kindsChanged(carried.shape, (kinds) => ({
                  ...kinds,
                  number: { most: { value: exact(to), exclusive: false } },
                })),
              },
            },
          };
    });
    return withDefinitions(root, { parameter });
  };
}

function componentIs(name: string, shapeIn: (root: Root) => Shape | undefined): (r: Root) => Root {
  return (root) => {
    const is = shapeIn(root);
    if (is === undefined) {
      throw new Error('there is no shape to put there');
    }
    const shape = root.definitions.shape.map((one) =>
      isDeepStrictEqual(one.id, at(named(name))) ? { ...one, is } : one,
    );
    return withDefinitions(root, { shape });
  };
}

const REFERENCE = { $ref: '#/components/schemas/error.NOT_FOUND' };
const USES_NOT_FOUND = STATED.filter(
  ({ address, schema }) => address[1] === 'error.NOT_FOUND' || isDeepStrictEqual(schema, REFERENCE),
);

const addressesOf = (stated: readonly StatedSchema[]): readonly string[] =>
  stated.map(({ address }) => address.join(' '));

//#endregion

describe('the request body left open is seen, and nothing else is', () => {
  const body = STATED.filter(({ kind }) => kind === 'body');

  it('in Zod', async () => {
    const output = await zodOf(CLOSED.root, (text) => broken(text, openedWhere('lessonSlugs')));

    expect(failing(decideAll(output))).toEqual(addressesOf(body));
  });

  it('in JSON Schema', () => {
    const output = jsonSchemaOf(CLOSED.root, (schema, address) => {
      const { additionalProperties, ...open } = schema;
      const isBody = body.some((one) => isDeepStrictEqual(one.address, address));
      return isBody && additionalProperties === false ? open : schema;
    });

    expect(failing(decideAll(output))).toEqual(addressesOf(body));
  });
});

describe.each(OUTPUTS)('a break is seen in %s, at its address and no other', (_name, outputOf) => {
  const limited = addressesOf(LIMITED ? [LIMITED] : []);

  it.each<readonly [string, (root: Root) => Root, readonly string[], number]>([
    ['one `maximum` is one more', maximumMoved(301n), limited, 1],
    ['one `maximum` is one less', maximumMoved(299n), limited, 1],
    [
      'a component has the schema of the request body',
      componentIs(
        'error.NOT_FOUND',
        (root) => root.definitions.media.find(({ id }) => isDeepStrictEqual(id, BODY))?.is.whole,
      ),
      addressesOf(USES_NOT_FOUND),
      32,
    ],
  ])('%s', async (_what, change, addresses, count) => {
    const found = failing(decideAll(await outputOf(change(CLOSED.root))));

    expect(found).toEqual(addresses);
    expect(found).toHaveLength(count);
  });

  it('but not where a component has the schema of another that decides alike', async () => {
    const change = componentIs(
      'error.NOT_FOUND',
      (root) => definitionAt(root, 'shape', at(named('error.BAD_REQUEST')))?.is,
    );

    expect(failing(decideAll(await outputOf(change(CLOSED.root))))).toEqual([]);
  });
});
