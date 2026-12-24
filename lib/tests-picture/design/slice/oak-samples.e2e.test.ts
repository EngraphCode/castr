/**
 * Every schema of Oak's document decides every sample as Ajv decides it by the raw document,
 * both as a written Zod module and as written JSON Schema (SPEC-G-4).
 *
 * The schemas to prove are counted in the raw text (`proof/stated.ts`) and never in what
 * was read, so one the reader lost fails here. The samples are the judge's, which throws
 * where a schema has none accepted or none refused. A value that is accepted must also be
 * given back as it was, so a schema that changes a value is seen as one that refuses it is.
 *
 * Zod and Ajv are known to differ on some texts of `uri` (SPEC-P-8). No sample is one of
 * them: they are listed here with the places they apply to, and held to differ there.
 *
 * A sample shows what it tries and no more. A value added to an `enum` is seen where it is
 * close to one that is stated (`proof/samples.ts`), and not where it is any other.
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
  isArrayLiteralExpression,
  isCallExpression,
  isObjectLiteralExpression,
  isPropertyAccessExpression,
  isStringLiteral,
} from 'typescript';
import type { Use } from '../boundary.js';
import type { CallExpression, Expression, Node } from 'typescript';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import { isJsonObject } from '../../rows/json.js';
import type { JsonObject } from '../../rows/json.js';
import { at, named } from '../build.js';
import { exact } from '../exact.js';
import type { ByKind, Shape } from '../model.js';
import { definitionAt, faultsIn, partsOf, reachedBy } from '../root.js';
import type { Defined, Definitions, Kind, Root } from '../root.js';
import { ofKinds, saying } from '../shapes.js';

import { closeObjects } from './close.js';
import { broken, load } from './proof/agree.js';
import type { Change } from './proof/agree.js';
import { judge } from './proof/samples.js';
import { schemasIn, statedSchemas, unstatedIn } from './proof/stated.js';
import type { StatedSchema } from './proof/stated.js';
import { operationsOf } from './edit/edited.js';
import { printMediaType } from './grammar/media-type.js';
import { printMethod } from './grammar/method.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './result.js';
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
const JUDGEMENTS = new Map<string, Judged>();

interface Judged {
  readonly accepts: (value: unknown) => boolean;
  readonly samples: ReturnType<typeof judge>['samples'];
}

/**
 * What Ajv decides by a raw schema, and its samples, kept by the schema's own text: most of the
 * 206 are stated in the same words as another, and are judged alike. Each is still decided.
 */
function judged(schema: JsonObject): Judged {
  const text = JSON.stringify(schema);
  const known = JUDGEMENTS.get(text);
  if (known !== undefined) {
    return known;
  }
  const { accepts, samples } = judge(schema, COMPONENTS);
  JUDGEMENTS.set(text, { accepts, samples });
  return { accepts, samples };
}

/** A stated schema, what Ajv decides by it, and the samples to decide. */
const JUDGED = STATED.map((stated) => ({ stated, ...judged(stated.schema) }));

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

const VALIDATORS = new Map<string, (value: unknown) => boolean>();

/** What Ajv makes of the text of a written schema, kept by that text: one text is one validator. */
function validatorOf(text: string): (value: unknown) => boolean {
  const known = VALIDATORS.get(text);
  if (known !== undefined) {
    return known;
  }
  const ajv = new Ajv2020({ strict: true, strictTypes: false, ownProperties: true });
  addFormats.default(ajv);
  const validate = ajv.compile(objectIn(JSON.parse(text)));
  const decide = (value: unknown): boolean => validate(value);
  VALIDATORS.set(text, decide);
  return decide;
}

/** The JSON Schemas of a root, each changed where a test breaks them. */
function jsonSchemaOf(
  root: Root,
  change: (schema: JsonObject, address: readonly string[]) => JsonObject = (schema) => schema,
): Output {
  const written = given(writeJsonSchemas(root));
  return (address) => {
    // As a consumer has it: after its trip through text.
    const text = JSON.stringify(given(alone(written, ...address)));
    const validate = validatorOf(JSON.stringify(change(objectIn(JSON.parse(text)), address)));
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

/** How many samples there are, which are what "every sample" means here. */
const COUNTS = [
  { kind: 'component', schemas: 3, accepted: 108, refused: 168, disagreements: 0 },
  { kind: 'parameter', schemas: 77, accepted: 586, refused: 1431, disagreements: 0 },
  { kind: 'body', schemas: 1, accepted: 18, refused: 27, disagreements: 0 },
  { kind: 'response', schemas: 124, accepted: 28405, refused: 46974, disagreements: 0 },
  { kind: 'header', schemas: 1, accepted: 3, refused: 9, disagreements: 0 },
  { kind: 'all', schemas: 206, accepted: 29120, refused: 48609, disagreements: 0 },
];

function countsOf(decided: readonly Decided[]): readonly object[] {
  const sum = (some: readonly Decided[], of: (one: Decided) => number): number =>
    some.reduce((total, one) => total + of(one), 0);
  return [...KINDS, 'all'].map((kind) => {
    const some = decided.filter(({ stated }) => kind === 'all' || stated.kind === kind);
    return {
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

/** Every schema a stated one uses, those its references name included. */
function reached({ schema }: StatedSchema): readonly JsonObject[] {
  return schemasIn(schema).flatMap(({ schema: one }) => {
    const { $ref } = one;
    const named = Object.keys(COMPONENTS).find((name) => $ref === `#/components/schemas/${name}`);
    if ($ref !== undefined && named === undefined) {
      throw new Error('a reference names no component', { cause: $ref });
    }
    return named === undefined
      ? [one]
      : schemasIn(objectIn(COMPONENTS[named])).map((inside) => inside.schema);
  });
}

function isFreeText({ type, ...others }: JsonObject): boolean {
  const isText = type === 'string' || (Array.isArray(type) && type.includes('string'));
  return isText && !['const', 'enum', 'format'].some((keyword) => keyword in others);
}

function addressesOf(stated: readonly StatedSchema[]): readonly string[] {
  return stated.map(({ address }) => address.join(' '));
}

function addressesWith(test: (schema: JsonObject) => boolean): readonly string[] {
  return addressesOf(STATED.filter((stated) => reached(stated).some(test)));
}

//#endregion
//#region the known limit of `uri`

/**
 * Texts that Zod's `z.url()`, which is the WHATWG URL Standard, and Ajv's `uri`, which is
 * RFC 3986, decide differently: whether Ajv accepts each, and whether Zod does.
 */
const LIMIT: readonly (readonly [string, boolean, boolean])[] = [
  ['https://example.org/a b', false, true],
  [' https://example.org/a ', false, true],
  ['https://example.org/\u00e9', false, true],
  ['https://example.org/{id}', false, true],
  ['https://example.org/%zz', false, true],
  ['http://', true, false],
  ['http://example.org:99999/', true, false],
];

const JSON_TYPE = 'application/json';
/** The places in Oak's document where the limit applies, by address and the keys from there. */
const LIMIT_PLACES: readonly (readonly [string, string])[] = [
  [`responses /lessons/{lesson}/assets get 200 ${JSON_TYPE}`, 'properties oakUrl'],
  ['headers /lessons/{lesson}/assets/{type} get 302 Location', ''],
  [`responses /lessons/{lesson}/summary get 200 ${JSON_TYPE}`, 'properties canonicalUrl'],
  [`responses /lessons/{lesson}/summary get 200 ${JSON_TYPE}`, 'properties oakUrl'],
  [`responses /search/lessons get 200 ${JSON_TYPE}`, 'items properties oakUrl'],
];

/** A copy of a value for each place in it that holds the judge's address, with a text there. */
function withText(value: unknown, text: string): readonly unknown[] {
  if (value === 'https://example.org/a?b=c') {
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

/** What Ajv and an output decide of a text, at each place that holds an address. */
function decidedOf(text: string, output: Output): readonly (readonly [boolean, boolean])[] {
  return JUDGED.flatMap(({ stated: { address }, accepts, samples }) => {
    // The judge's first sample is its good one, which has every key.
    const values = withText(samples[0]?.value, text);
    return values.map((value) => [accepts(value), output(address)(value).accepted] as const);
  });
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

    console.table(countsOf(decided));
    expect(faultsIn(CLOSED.root)).toEqual([]);
    expect(decided.filter((one) => one.accepted === 0 || one.refused === 0)).toEqual([]);
    expect(decided.flatMap(({ disagreements }) => disagreements)).toEqual([]);
    expect(countsOf(decided)).toEqual(COUNTS);
  });

  it('is known to differ on 7 texts of `uri`, at 5 places, where it is Zod', async () => {
    const output = await outputOf(CLOSED.root);

    expect(LIMIT.map(([text]) => [text, decidedOf(text, output)])).toEqual(
      LIMIT.map(([text, byAjv, byZod]) => [
        text,
        LIMIT_PLACES.map(() => [byAjv, name === 'Zod' ? byZod : byAjv]),
      ]),
    );
  });
});

it('the known limit of `uri` applies at 5 places, and none of its texts is a sample', () => {
  const places = STATED.flatMap(({ address, schema }) =>
    schemasIn(schema)
      .filter((one) => 'format' in one.schema)
      .map(({ keys }) => [address.join(' '), keys.join(' ')]),
  );
  const uri = judge({ type: 'string', format: 'uri' }, {}).samples.map(({ value }) => value);

  expect(places).toEqual(LIMIT_PLACES);
  expect(LIMIT.filter(([text]) => uri.includes(text))).toEqual([]);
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
    return operationsOf(CLOSED.root).flatMap(({ path, method, operation: { is } }) =>
      (is.body ? targetOf(CLOSED.root, 'body', is.body).is.content : [])
        .filter(({ media }) => isDeepStrictEqual(targetOf(CLOSED.root, 'media', media).id, id))
        .map(({ range }) => ['bodies', path, printMethod(method), printMediaType(range)]),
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

//#region breaks

function targetOf<K extends Kind>(root: Root, kind: K, use: Use<K>): Defined<K> {
  const found = reachedBy(root, use)?.part;
  if (found === undefined) {
    throw new Error(`the root holds no such ${kind}`);
  }
  return found;
}

/** A shape with what it says of each kind of value changed. */
function kindsChanged(shape: Shape, change: (kinds: ByKind) => ByKind): Shape {
  switch (shape.kind) {
    case 'by-kind':
      return ofKinds(change(shape.kinds));
    case 'said':
      return saying(shape.said, kindsChanged(shape.of, change));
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
    const [, path, method, , name] = LIMITED?.address ?? [];
    const used = operationsOf(root)
      .filter((one) => one.path === path && printMethod(one.method) === method)
      .flatMap(({ operation: { is } }) =>
        is.parameters.map((use) => targetOf(root, 'parameter', use)),
      )
      .find(({ is }) => is.name === name);
    const parameter = partsOf(root.definitions.parameter).map((one) => {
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

/** Puts something else in place of each call of some of Zod's builders. It may hold the call. */
function callsBecome(
  names: readonly string[],
  change: (call: CallExpression) => Expression,
): Change {
  const met = new WeakSet<Node>();
  return (node) => {
    if (
      met.has(node) ||
      !isCallExpression(node) ||
      !isPropertyAccessExpression(node.expression) ||
      !names.includes(node.expression.name.text)
    ) {
      return undefined;
    }
    met.add(node);
    return change(node);
  };
}

function method(on: Expression, name: string, ...args: readonly Expression[]): CallExpression {
  return factory.createCallExpression(
    factory.createPropertyAccessExpression(on, name),
    undefined,
    args,
  );
}

/** A written schema of listed texts with one more, made from the last of them. */
function withOneMore(other: (text: string) => string): (call: CallExpression) => Expression {
  return ({ arguments: [stated] }) => {
    const texts = stated && isArrayLiteralExpression(stated) ? stated.elements : [stated];
    const all = texts.map((text) => {
      if (text === undefined || !isStringLiteral(text)) {
        throw new Error('the break knows listed texts only');
      }
      return text.text;
    });
    const more = [...all, ...all.slice(-1).map(other)];
    return method(
      factory.createIdentifier('z'),
      'enum',
      factory.createArrayLiteralExpression(more.map((text) => factory.createStringLiteral(text))),
    );
  };
}

//#endregion

describe('a written Zod module that changes a text, or refuses one, is seen in each schema with a free one', () => {
  const free = addressesWith(isFreeText);

  it.each<readonly [string, (call: CallExpression) => Expression]>([
    ['in lower case', (call) => method(call, 'toLowerCase')],
    ['without the spaces around it', (call) => method(call, 'trim')],
    ['normalised', (call) => method(call, 'normalize')],
    [
      'of 4,999 characters at most',
      (call) => method(call, 'max', factory.createNumericLiteral(4999)),
    ],
  ])('%s', async (_what, change) => {
    const output = await zodOf(CLOSED.root, (text) =>
      broken(text, callsBecome(['string'], change)),
    );
    const found = failing(decideAll(output));

    expect(found).toEqual(free);
    expect(found).toHaveLength(146);
  });
});

describe('a written Zod module that accepts more than the listed texts is seen in each schema with a list', () => {
  const listed = addressesWith((schema) => 'enum' in schema || 'const' in schema);

  it.each<readonly [string, (call: CallExpression) => Expression]>([
    ['one in another case', withOneMore((text) => text.toUpperCase())],
    ['one with a character more', withOneMore((text) => `${text}x`)],
    [
      'one as another type',
      (call) =>
        method(
          method(
            factory.createPropertyAccessExpression(factory.createIdentifier('z'), 'coerce'),
            'string',
          ),
          'pipe',
          call,
        ),
    ],
  ])('%s', async (_what, change) => {
    const breaks = callsBecome(['enum', 'literal'], change);
    const output = await zodOf(CLOSED.root, (text) => broken(text, breaks));
    const found = failing(decideAll(output));

    expect(found).toEqual(listed);
    expect(found).toHaveLength(48);
  });
});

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
