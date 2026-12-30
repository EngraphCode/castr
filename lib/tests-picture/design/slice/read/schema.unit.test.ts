/**
 * The schemas of one operation of Oak's document become shapes, and every keyword that is
 * not read is refused where it stands.
 */

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { NONE, STRING, array, at, fields, named, object, ref } from '../../build.js';
import { canonical } from '../../canonical.js';
import { constantOf, exact } from '../../exact.js';
import type { Bare, Shape } from '../../model.js';
import { nodeAt } from './pointer.js';
import { readNamedSchema, readSchema } from './schema.js';
import { readText } from './source.js';
import type { Steps } from '../../types/place.js';
import type { Read, Rejection, SourceNode } from './source.js';

function rootOf(text: string, format: 'json' | 'yaml' = 'json'): SourceNode {
  const read = readText(text, format);
  if (!read.ok) {
    throw new Error(JSON.stringify(read.error));
  }
  return read.value;
}

const OAK = rootOf(
  readFileSync(
    new URL(
      '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
const OPERATION: Steps = ['paths', '/subjects/{subject}/key-stages', 'get'];

/** A schema read, and no place of it: what the places are is for the test of the record. */
function shapeRead(node: SourceNode, root: SourceNode): Read<Shape> {
  const read = readSchema(node, root);
  return read.ok ? { ok: true, value: read.value } : read;
}

function schemaAt(...steps: Steps): Read<Shape> {
  const node = nodeAt(OAK, [...OPERATION, ...steps]);
  if (node === undefined) {
    throw new Error('the document has no such schema');
  }
  return shapeRead(node, OAK);
}

function responseSchema(status: string): Read<Shape> {
  return schemaAt('responses', status, 'content', 'application/json', 'schema');
}

function said(of: Bare, about: Extract<Shape, { kind: 'said' }>['said']): Shape {
  return { kind: 'said', said: about, of };
}

/** A schema read as a whole document. */
function shapeOf(schema: object): Read<Shape> {
  const root = rootOf(JSON.stringify(schema));
  return shapeRead(root, root);
}

/** The kind of each refusal, with the steps to where it stands. */
function refusalsOf(schema: object): readonly (readonly [Rejection['kind'], ...Steps])[] {
  const read = shapeOf(schema);
  return read.ok ? [] : read.error.map(({ kind, at: { steps } }) => [kind, ...steps]);
}

describe("the operation's schemas", () => {
  it('reads the 200 response: a list of closed objects, with its one example', () => {
    const stage = object({
      fields: fields(
        {
          keyStageTitle: said(STRING, {
            description: 'The key stage title for the given key stage',
          }),
          keyStageSlug: said(STRING, {
            description: 'The unique identifier for a given key stage',
          }),
        },
        ['keyStageTitle', 'keyStageSlug'],
      ),
      rest: NONE,
    });
    const example = [1, 2, 3, 4].map((stageNumber) => ({
      keyStageTitle: `Key Stage ${String(stageNumber)}`,
      keyStageSlug: `ks${String(stageNumber)}`,
    }));
    const expected = said(array({ after: stage }), {
      description:
        'The key stage slug identifiers for which this subject has content available for',
      examples: [constantOf(example)],
    });
    expect(responseSchema('200')).toEqual({ ok: true, value: expected });
    expect(canonical(expected)).toEqual(expected);
  });

  it('reads the parameter: one of seventeen texts', () => {
    const read = schemaAt('parameters', '0', 'schema');
    expect(read).toMatchObject({
      ok: true,
      value: { kind: 'said', said: { examples: [constantOf('maths')] }, of: { kind: 'values' } },
    });
    const values = read.ok && read.value.kind === 'said' ? read.value.of : undefined;
    expect(values).toMatchObject({ values: { length: 17, 0: constantOf('art') } });
  });

  it.each([
    ['400', 'error.BAD_REQUEST'],
    ['401', 'error.UNAUTHORIZED'],
    ['404', 'error.NOT_FOUND'],
  ])('reads the %s response as an edge to %s, which is a definition', (status, name) => {
    expect(responseSchema(status)).toEqual({ ok: true, value: ref(at(named(name))) });
    expect(readNamedSchema(OAK, name)).toMatchObject({
      ok: true,
      value: {
        id: at(named(name)),
        aliases: [],
        is: {
          kind: 'said',
          said: { description: 'The error information', examples: [{ kind: 'object' }] },
          of: {
            kinds: {
              object: {
                rest: NONE,
                fields: new Map([
                  ['message', expect.objectContaining({ presence: 'required' })],
                  ['code', expect.objectContaining({ presence: 'required' })],
                  ['issues', expect.objectContaining({ presence: 'optional' })],
                ]),
              },
            },
          },
        },
      },
    });
  });

  it('has no definition for a name the document does not give', () => {
    expect(readNamedSchema(OAK, 'toString')).toBeUndefined();
  });
});

describe('what a schema says', () => {
  it('keeps an object whose other keys the source says nothing of as it stands', () => {
    expect(shapeOf({ type: 'object', properties: { a: { type: 'string' } } })).toEqual({
      ok: true,
      value: object({ fields: fields({ a: STRING }) }),
    });
  });

  it('keeps words beside a reference, and an edge to itself', () => {
    const root = rootOf(
      JSON.stringify({
        components: {
          schemas: {
            'a/b': {
              type: 'object',
              properties: { next: { $ref: '#/components/schemas/a~1b', title: 'Next' } },
            },
          },
        },
      }),
    );
    const id = at(named('a/b'));
    expect(readNamedSchema(root, 'a/b')).toEqual({
      ok: true,
      value: {
        id,
        aliases: [],
        is: object({ fields: fields({ next: said(ref(id), { title: 'Next' }) }) }),
      },
    });
  });

  it('keeps a default, and a number in it exactly', () => {
    const root = rootOf('{"type": "string", "default": [12345678901234567891]}');
    expect(shapeRead(root, root)).toEqual({
      ok: true,
      value: said(STRING, {
        default: {
          kind: 'array',
          items: [{ kind: 'number', value: exact(12345678901234567891n) }],
        },
      }),
    });
  });

  it('refuses a number JSON does not write', () => {
    const root = rootOf('type: string\nexample: 0x1F', 'yaml');
    expect(shapeRead(root, root)).toMatchObject({
      ok: false,
      error: [{ kind: 'NOT-YET-BUILT', at: { steps: ['example'] } }],
    });
  });
});

it('a list of no values is no value, in the one form that has', () => {
  expect(shapeOf({ type: 'string', enum: [] })).toEqual({ ok: true, value: NONE });
});

describe('what is refused, where it stands', () => {
  it.each([
    ['a keyword', { type: 'string', minLength: 1 }, ['minLength']],
    ['a keyword of another kind', { type: 'string', properties: {} }, ['properties']],
    ['an unknown keyword', { type: 'string', 'x-mine': 1 }, ['x-mine']],
    ['a reference to a schema with no name', { $ref: '#' }, ['$ref']],
    ['a schema with no type', { description: 'x' }, []],
    ['a whole number', { type: 'integer' }, ['type']],
    ['a value the type refuses', { type: 'string', enum: ['a', 1] }, ['enum', '1']],
    [
      'extra keys with a schema',
      { type: 'object', additionalProperties: {} },
      ['additionalProperties'],
    ],
    ['open objects', { type: 'object', additionalProperties: true }, ['additionalProperties']],
    ['a required key with no schema', { type: 'object', required: ['a'] }, ['required', '0']],
    ['a list that says nothing of its items', { type: 'array' }, []],
    ['a bound on a list', { type: 'array', items: { type: 'string' }, maxItems: 1 }, ['maxItems']],
  ])('leaves %s unbuilt', (_name, schema, steps) => {
    expect(refusalsOf(schema)).toEqual([['NOT-YET-BUILT', ...steps]]);
  });

  it.each([
    ['a type that is no type', { type: 'text' }, ['type']],
    ['a type that is not text', { type: 1 }, ['type']],
    ['a description that is not text', { type: 'string', description: 1 }, ['description']],
    ['properties that are not an object', { type: 'object', properties: [] }, ['properties']],
    ['a required key that is not text', { type: 'object', required: [1] }, ['required', '0']],
    ['a schema that is not one', { type: 'array', items: 7 }, ['items']],
    ['a choice of nothing', { type: 'object', oneOf: [] }, ['oneOf']],
    ['a reference with no target', { $ref: '#/components/schemas/A' }, ['$ref']],
  ])('does not read %s', (_name, schema, steps) => {
    expect(refusalsOf(schema)).toEqual([['NOT-READ', ...steps]]);
  });

  it('says every refusal, however deep', () => {
    const deep = {
      type: 'object',
      properties: {
        a: { type: 'array', items: { type: 'string', pattern: 'x', format: 'date' }, maxItems: 1 },
        b: { type: 'integer' },
        c: { $ref: '#', type: 'string' },
        d: { type: 'object', oneOf: [], minProperties: 1 },
      },
      maxProperties: 2,
    };
    expect(refusalsOf(deep)).toEqual([
      ['NOT-YET-BUILT', 'properties', 'a', 'items', 'format'],
      ['NOT-YET-BUILT', 'properties', 'a', 'items', 'pattern'],
      ['NOT-YET-BUILT', 'properties', 'a', 'maxItems'],
      ['NOT-YET-BUILT', 'properties', 'b', 'type'],
      ['NOT-YET-BUILT', 'properties', 'c', '$ref'],
      ['NOT-YET-BUILT', 'properties', 'c', 'type'],
      ['NOT-READ', 'properties', 'd', 'oneOf'],
      ['NOT-YET-BUILT', 'properties', 'd', 'minProperties'],
      ['NOT-YET-BUILT', 'maxProperties'],
    ]);
  });

  it('gives the line and column', () => {
    const root = rootOf('{\n  "type": "string",\n  "maxLength": 3\n}');
    expect(shapeRead(root, root)).toMatchObject({
      ok: false,
      error: [
        {
          at: { where: { line: 3, column: 16 } },
          why: { of: { says: 'the keyword', keyword: 'maxLength' } },
        },
      ],
    });
  });
});
