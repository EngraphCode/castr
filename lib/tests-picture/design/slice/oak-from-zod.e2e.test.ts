/**
 * Every schema of Oak's document returns from the Zod written for it.
 *
 * What this shows is that the written Zod holds enough to come back. It does not show that
 * Castr can read Zod: the reader here is Zod's own JSON Schema converter, a stand-in which
 * runs the schemas and never sees the text they were written in. Nor can it tell an absent
 * value from one that is `undefined`: it gives `exactOptional` and `optional` alike.
 *
 * Each of the 206 outermost schemas is compared with the raw document's in two ways: by its
 * text, where every difference let through is in one list with its reason, and by what Ajv
 * decides. Then what was written is broken on purpose, to see the loss found.
 */

import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import {
  factory,
  isIdentifier,
  isObjectLiteralExpression,
  isPropertyAssignment,
  isStringLiteral,
  isVariableDeclaration,
} from 'typescript';
import type { Expression } from 'typescript';
import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../refusals/judge.js';

import { closeObjects } from './close.js';
import { broken, callInstead, compileSchemas } from './proof/agree.js';
import type { Change } from './proof/agree.js';
import {
  differences,
  disagreements,
  judged,
  membersOf,
  schemasFrom,
  schemasOf,
} from './proof/from-zod.js';
import type { Difference } from './proof/from-zod.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './read/source.js';
import { writeZodModule } from './write/zod/module.js';

const TEXT = readFileSync(
  new URL(
    '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
    import.meta.url,
  ),
  'utf8',
);
const RAW: JsonValue = JSON.parse(TEXT);

function given<T, E>(result: Result<T, E>): T {
  if (!result.ok) {
    throw new Error('Oak’s document was refused', { cause: result.error });
  }
  return result.value;
}

//#region the differences let through

interface Permitted {
  readonly what: string;
  /** Whose it is. What the converter does matters to this stand-in only. */
  readonly by: 'Castr' | 'the converter';
  readonly why: string;
  readonly is: (one: Difference) => boolean;
}

const PERMITTED: readonly Permitted[] = [
  {
    what: 'an `example` is a list of one in `examples`',
    by: 'Castr',
    why: 'the model holds one list of examples, and 2020-12 deprecates `example`',
    is: ({ key, from, to }) =>
      (key === 'example' || key === 'examples') &&
      !from.has('examples') &&
      !to.has('example') &&
      isDeepStrictEqual(to.get('examples'), [from.get('example')]),
  },
  {
    what: 'an `enum` of one value is a `const`',
    by: 'Castr',
    why: 'the model holds the values, and both words accept that one',
    is: ({ key, from, to }) =>
      (key === 'enum' || key === 'const') &&
      !from.has('const') &&
      !to.has('enum') &&
      isDeepStrictEqual(from.get('enum'), [to.get('const')]),
  },
  {
    what: '`type: object` beside `oneOf` is not said again',
    by: 'Castr',
    why: 'every branch says it, so it refuses nothing more',
    is: ({ key, stated, returned, from }) =>
      key === 'type' &&
      stated === 'object' &&
      returned === undefined &&
      from.has('oneOf') &&
      [...membersOf(from.get('oneOf')).values()].every(
        (branch) => membersOf(branch).get('type') === 'object',
      ),
  },
  {
    what: '`propertyNames: { type: string }` is not said',
    by: 'Castr',
    why: 'every key is a string, so it refuses nothing',
    is: ({ key, stated, returned }) =>
      key === 'propertyNames' &&
      isDeepStrictEqual(stated, { type: 'string' }) &&
      returned === undefined,
  },
  {
    what: 'an object that states no policy for unknown keys is closed',
    by: 'Castr',
    why: 'its profile closes it, and gives the place',
    is: ({ key, stated, returned, from }) =>
      key === 'additionalProperties' &&
      stated === undefined &&
      returned === false &&
      from.get('type') === 'object' &&
      !from.has('unevaluatedProperties'),
  },
  {
    what: 'an object with no named keys has an empty `properties`',
    by: 'the converter',
    why: 'it writes `properties` for every object',
    is: ({ key, stated, returned }) =>
      key === 'properties' && stated === undefined && isDeepStrictEqual(returned, {}),
  },
  {
    what: 'a component has a `$schema` and an `$id`',
    by: 'the converter',
    why: 'it makes a resource of everything that is registered',
    is: ({ at, key, stated }) =>
      at.length === 3 &&
      at[0] === 'components' &&
      (key === '$schema' || key === '$id') &&
      stated === undefined,
  },
];

function notPermitted(found: readonly Difference[]): readonly Difference[] {
  return found.filter((one) => !PERMITTED.some(({ is }) => is(one)));
}

//#endregion

const STATED = schemasOf(RAW);
const ADDRESSES = STATED.map(({ address }) => address);
const SOURCE = given(readText(TEXT, 'json'));
const CLOSED = given(closeObjects(given(readDocument(SOURCE, (node) => readSchema(node, SOURCE)))));
const WRITTEN = given(writeZodModule(CLOSED.root));
const RETURNED = await schemasFrom(WRITTEN, ADDRESSES);
const SAMPLES = judged(STATED);

describe('Oak’s schemas return from the Zod written for them', () => {
  const found = differences(STATED, RETURNED);

  it('all 206 of them, with no difference that is not in the list', () => {
    expect(new Set(ADDRESSES.map((address) => JSON.stringify(address))).size).toBe(206);
    expect(notPermitted(found)).toEqual([]);
  });

  it('and each entry of the list is met, so that none outlives its reason', () => {
    expect(PERMITTED.map(({ what, by, is }) => [what, by, found.filter(is).length])).toEqual([
      ['an `example` is a list of one in `examples`', 'Castr', 2 * 122],
      ['an `enum` of one value is a `const`', 'Castr', 2 * 4],
      ['`type: object` beside `oneOf` is not said again', 'Castr', 16],
      ['`propertyNames: { type: string }` is not said', 'Castr', 2],
      ['an object that states no policy for unknown keys is closed', 'Castr', 1],
      ['an object with no named keys has an empty `properties`', 'the converter', 2],
      ['a component has a `$schema` and an `$id`', 'the converter', 2 * 3],
    ]);
  });

  it('closed at the one place where Castr closed an object, and at no other', () => {
    expect(CLOSED.places).toHaveLength(1);
    expect(found.filter(({ key }) => key === 'additionalProperties').map(({ at }) => at)).toEqual([
      [
        'bodies',
        'getLessonsPostCheckRestrictedLessons',
        'application/json',
        'additionalProperties',
      ],
    ]);
  });

  it('with the 93 references to its three named schemas, each by the same name', () => {
    const references = RETURNED.flatMap(({ schema }) => membersOf(schema).get('$ref') ?? []);

    expect(references).toHaveLength(93);
    expect(new Set(references)).toEqual(
      new Set([
        '#/components/schemas/error.BAD_REQUEST',
        '#/components/schemas/error.UNAUTHORIZED',
        '#/components/schemas/error.NOT_FOUND',
      ]),
    );
  });

  it('and decide every sample as the document does', () => {
    const count = SAMPLES.reduce((sum, { schema }) => sum + schema.length, 0);

    console.log(`${String(count)} samples of ${String(SAMPLES.length)} schemas`);
    expect(disagreements(SAMPLES, RETURNED)).toEqual([]);
  });
});

describe('what Oak’s document has none of returns too', () => {
  const SCHEMAS = {
    text: { type: 'string', title: 'Text', description: 'Some text', default: 'a' },
    'only a reference': { $ref: '#/components/schemas/text' },
    holder: {
      type: 'object',
      properties: {
        own: { $ref: '#/components/schemas/only a reference' },
        target: { $ref: '#/components/schemas/text' },
        list: { type: 'array', items: { $ref: '#/components/schemas/text' } },
      },
      required: ['target'],
      additionalProperties: false,
    },
  };
  const compiled = compileSchemas(SCHEMAS);

  it('a reference inside a schema, and a component that is only a reference', async () => {
    const stated = schemasOf(JSON.parse(compiled.text)).filter(
      ({ address }) => address[0] === 'components',
    );
    const returned = await schemasFrom(
      compiled.schemas,
      stated.map(({ address }) => address),
    );

    expect(stated).toHaveLength(3);
    expect(notPermitted(differences(stated, returned))).toEqual([]);
  });
});

//#region what is broken

function keyed(key: string, change: (value: Expression) => Expression | undefined): Change {
  return (node) => {
    const value =
      isPropertyAssignment(node) && isStringLiteral(node.name) && node.name.text === key
        ? change(node.initializer)
        : undefined;
    return value && factory.createPropertyAssignment(factory.createStringLiteral(key), value);
  };
}

/** Each response that refers to a named schema is written as a copy of that schema. */
function copiesForReferences(): Change {
  const declared = new Map<string, Expression>();
  const copied = keyed('application/json', (value) =>
    isIdentifier(value) ? declared.get(value.text) : undefined,
  );
  return (node) => {
    if (isVariableDeclaration(node) && isIdentifier(node.name) && node.initializer) {
      declared.set(node.name.text, node.initializer);
    }
    return copied(node);
  };
}

function renamed(from: string, to: string): Change {
  return (node) =>
    isPropertyAssignment(node) && isStringLiteral(node.name) && node.name.text === from
      ? factory.createPropertyAssignment(factory.createStringLiteral(to), node.initializer)
      : undefined;
}

/** The first description of the module is gone, and what stood beside it is not. */
function oneDescriptionGone(): Change {
  let gone = false;
  return (node) => {
    if (gone || !isObjectLiteralExpression(node)) {
      return undefined;
    }
    const rest = node.properties.filter(
      ({ name }) => name === undefined || !isStringLiteral(name) || name.text !== 'description',
    );
    gone = rest.length < node.properties.length;
    return gone ? factory.createObjectLiteralExpression(rest) : undefined;
  };
}

//#endregion

describe('the comparison sees what the Zod lost', () => {
  async function after(change: Change) {
    const returned = await schemasFrom(broken(WRITTEN, change), ADDRESSES);
    return { returned, lost: notPermitted(differences(STATED, returned)) };
  }
  const countOf = (lost: readonly Difference[]) => {
    const counts = new Map<string, number>();
    for (const { key } of lost) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Object.fromEntries(counts);
  };

  it('that objects are closed: z.object for z.strictObject', async () => {
    const { returned, lost } = await after(callInstead('strictObject', 'object'));

    expect(countOf(lost)).toEqual({ additionalProperties: 243 });
    expect(disagreements(SAMPLES, returned)).not.toEqual([]);
  });

  it('that one branch alone may accept: z.union for z.xor', async () => {
    const { lost } = await after(callInstead('xor', 'union'));

    // Eight of the 16 are inside another, which is already reported whole.
    expect(countOf(lost)).toEqual({ oneOf: 8, anyOf: 8 });
  });

  it('the name of a component', async () => {
    const { lost } = await after(renamed('error.NOT_FOUND', 'schema_3'));

    expect(countOf(lost)).toEqual({ 'error.NOT_FOUND': 1, $ref: 31 });
  });

  it('a reference, written as a copy of what it refers to', async () => {
    const { returned, lost } = await after(copiesForReferences());

    expect(countOf(lost)).toMatchObject({ $ref: 93 });
    // No decision shows it.
    expect(disagreements(SAMPLES, returned)).toEqual([]);
  });

  it('a description', async () => {
    const { lost } = await after(oneDescriptionGone());

    expect(lost.map(({ at }) => at)).toEqual([
      ['components', 'error.BAD_REQUEST', 'properties', 'message', 'description'],
    ]);
  });
});
