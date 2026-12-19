/**
 * The Zod writer, from shapes written by hand to what the printed module decides.
 *
 * The module is written to a file and loaded, because it imports Zod by name.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { NONE, STRING, array, at, fields, named, object, ref } from '../../../build.js';
import { NOTHING, on, range } from '../../../build-boundary.js';
import { constantOf, exact } from '../../../exact.js';
import type { ObjectPart, Shape, Step } from '../../../model.js';
import type { Defined, Definitions, EdgeTo, Kind, Root, UseOf } from '../../../root.js';

import type { WriterRefusal } from '../refusal.js';

import { writeZodModule } from './module.js';

const NO_DEFINITIONS: Definitions = {
  shape: [],
  'path-item': [],
  operation: [],
  parameter: [],
  header: [],
  body: [],
  media: [],
  response: [],
  example: [],
  follow: [],
  callback: [],
  scheme: [],
  tag: [],
};

function document(definitions: Partial<Definitions>): Root {
  return {
    entry: {
      entry: 'api',
      api: {
        title: 'An API',
        version: '1',
        servers: [],
        security: [],
        tags: [],
        paths: [],
        webhooks: NOTHING,
        extensions: NOTHING,
      },
    },
    definitions: { ...NO_DEFINITIONS, ...definitions },
    resources: [],
    record: { written: [], unsaid: [] },
  };
}

function held<K extends Kind>(name: string, is: Defined<K>['is']): Defined<K> {
  return { id: at(named(name)), aliases: [], is };
}

function use<K extends Kind>(kind: K, name: string): UseOf<K> {
  const edge: EdgeTo<K> = { kind, target: { state: 'resolved', to: at(named(name)) } };
  return { edge };
}

function closed(shapes: Record<string, Shape>, required: readonly string[] = []): Shape {
  return object({ fields: fields(shapes, required), rest: NONE });
}

function listed(...values: string[]): Shape {
  return { kind: 'values', values: values.map((value) => constantOf(value)) };
}

const ISSUE = { message: 'a "quoted"\nline' };
const FAILURE: Shape = {
  kind: 'said',
  said: {
    title: 'It failed */ `${title}`',
    description: 'What went wrong',
    default: constantOf(null),
    examples: [constantOf([]), constantOf([ISSUE, -2.5])],
  },
  of: closed({ message: STRING, issues: array({ after: ref(at(named('an issue'))) }) }, [
    'message',
  ]),
};

/** One operation in the likeness of Oak's, and an error that refers to a later schema. */
const DOCUMENT = document({
  shape: [
    held('error.BAD_REQUEST', FAILURE),
    held('error-BAD_REQUEST', STRING),
    held('an issue', closed({ message: STRING }, ['message'])),
  ],
  operation: [
    held('operation', {
      name: 'get key-stages',
      tags: [],
      parameters: [use('parameter', 'subject')],
      responses: [
        { on: on(200), response: use('response', 'found') },
        { on: on(400), response: use('response', 'failed') },
      ],
      callbacks: NOTHING,
      deprecated: false,
      extensions: NOTHING,
    }),
  ],
  parameter: [
    held('subject', {
      name: 'subject',
      location: 'path',
      required: true,
      deprecated: false,
      mayBeEmpty: false,
      carried: {
        by: 'shape',
        shape: listed('art', 'maths', '__proto__'),
        styled: { style: 'simple', explode: false, reserved: false },
      },
      examples: NOTHING,
      extensions: NOTHING,
    }),
  ],
  response: ['found', 'failed'].map((name) =>
    held<'response'>(name, {
      headers: NOTHING,
      content: [
        {
          text: 'application/json',
          range: range('application', 'json'),
          media: use('media', name),
        },
      ],
      follows: NOTHING,
      extensions: NOTHING,
    }),
  ),
  media: [
    held('found', {
      whole: array({ after: closed({ slug: STRING, title: STRING }, ['slug', 'title']) }),
      examples: NOTHING,
      extensions: NOTHING,
    }),
    held('failed', {
      whole: ref(at(named('error.BAD_REQUEST'))),
      examples: NOTHING,
      extensions: NOTHING,
    }),
  ],
});

/** The schema at an address of a loaded module. */
function schemaAt(module: unknown, ...address: readonly string[]): z.ZodType {
  let found = module;
  for (const key of address) {
    const entries = typeof found === 'object' && found !== null ? Object.entries(found) : [];
    found = new Map<string, unknown>(entries).get(key);
  }
  if (!(found instanceof z.ZodType)) {
    throw new TypeError('no schema at this address', { cause: address });
  }
  return found;
}

describe('the printed module', () => {
  const temporary = join(import.meta.dirname, '../../../../.tmp');
  let directory = '';
  let loaded: unknown;

  beforeAll(async () => {
    const written = writeZodModule(DOCUMENT);
    if (!written.ok) {
      throw new Error('the document was refused', { cause: written.error });
    }
    mkdirSync(temporary, { recursive: true });
    directory = mkdtempSync(join(temporary, 'zod-'));
    const file = join(directory, 'module.mjs');
    writeFileSync(file, written.value);
    loaded = await import(pathToFileURL(file).href);
  });

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  const found = ['responses', 'get key-stages', '200', 'application/json'];
  const failed = ['responses', 'get key-stages', '400', 'application/json'];
  const subject = ['parameters', 'get key-stages', 'path', 'subject'];
  const component = ['components', 'error.BAD_REQUEST'];

  it.each([
    [subject, 'maths'],
    [subject, '__proto__'],
    [found, []],
    [found, [{ slug: 'ks1', title: 'Key Stage 1' }]],
    [failed, { message: 'no' }],
    [failed, { message: 'no', issues: [{ message: 'why' }] }],
    [component, { message: 'no' }],
    [['components', 'error-BAD_REQUEST'], ''],
  ])('accepts at %j the value %j, and leaves it as it is', (address, value) => {
    expect(schemaAt(loaded, ...address).safeParse(value)).toStrictEqual({
      success: true,
      data: value,
    });
  });

  it.each([
    [subject, 'Maths'],
    [subject, 1],
    [found, {}],
    [found, [{ slug: 'ks1' }]],
    [found, [{ slug: 'ks1', title: 1 }]],
    [found, [{ slug: 'ks1', title: 'Key Stage 1', more: 1 }]],
    [failed, { message: 'no', issues: undefined }],
    [failed, { message: 'no', issues: [{}] }],
    [failed, { issues: [] }],
    [component, null],
  ])('refuses at %j the value %j', (address, value) => {
    expect(schemaAt(loaded, ...address).safeParse(value).success).toBe(false);
  });

  it('says of a schema what its source said, each example whole', () => {
    expect(schemaAt(loaded, ...component).meta()).toStrictEqual({
      title: 'It failed */ `${title}`',
      description: 'What went wrong',
      default: null,
      examples: [[], [{ message: 'a "quoted"\nline' }, -2.5]],
    });
  });
});

describe('what the writer does not write is refused, with its place in the model', () => {
  function refusals(...shapes: readonly Shape[]): readonly unknown[] {
    const written = writeZodModule(
      document({ shape: shapes.map((shape, index) => held(String(index), shape)) }),
    );
    return written.ok
      ? []
      : written.error.map(({ kind, why, at: place }: WriterRefusal) => [kind, why, place.steps]);
  }

  function ofObject(part: Partial<ObjectPart>): Shape {
    return object({ rest: NONE, ...part });
  }

  const field = (name: string): Step => ({ step: 'field', name });
  const after: Step = { step: 'after' };

  it.each<readonly [string, Shape, readonly unknown[]]>([
    ['an unstated policy', object({}), ['NOT-YET-BUILT', 'unstated', []]],
    ['an open object', object({ rest: { kind: 'every' } }), ['NOT-YET-BUILT', 'every', []]],
    [
      'a count of keys',
      closed({ a: ofObject({ count: { least: 1n } }) }),
      ['NOT-YET-BUILT', 'count', [field('a')]],
    ],
    [
      'a pattern within items',
      array({
        after: {
          kind: 'by-kind',
          kinds: { string: { patterns: [{ dialect: 'ecma-262', source: 'a', flags: [] }] } },
        },
      }),
      ['NOT-YET-BUILT', 'patterns', [after]],
    ],
    [
      'a count of items',
      array({ after: STRING, length: { least: 1n } }),
      ['NOT-YET-BUILT', 'length', []],
    ],
    [
      'a direction',
      { kind: 'said', said: { direction: 'read-only' }, of: STRING },
      ['NOT-YET-BUILT', 'direction', []],
    ],
    [
      'an example no double is',
      {
        kind: 'said',
        said: { examples: [{ kind: 'number', value: exact(1n, 400n) }] },
        of: STRING,
      },
      ['UNEXPRESSIBLE', 'no double is this number', [{ step: 'data', path: ['examples', 0] }]],
    ],
    [
      'a target the document does not hold',
      ref(at(named('absent'))),
      ['NOT-YET-BUILT', 'the document does not hold the target', []],
    ],
    [
      'a shape that holds itself',
      ref(at(named('0'))),
      ['NOT-YET-BUILT', 'a shape that holds itself', []],
    ],
    ['a choice', { kind: 'some', of: [STRING] }, ['NOT-YET-BUILT', 'some', []]],
  ])('%s', (_what, shape, refusal) => {
    expect(refusals(shape)).toStrictEqual([refusal]);
  });

  it('a key Zod would misread, and only such a key', () => {
    const names = ['__proto__', 'constructor', 'own'];
    const shapes = Object.fromEntries(names.map((name) => [name, STRING]));

    expect(refusals(closed(shapes))).toMatchObject([
      ['UNEXPRESSIBLE', expect.any(String), [field('__proto__')]],
      ['UNEXPRESSIBLE', expect.any(String), [field('constructor')]],
    ]);
    expect(refusals(closed({ constructor: STRING }, ['constructor']))).toStrictEqual([]);
  });

  it('every refusal of a document, each once', () => {
    const open = object({});

    expect(refusals(open, ref(at(named('0'))), array({ after: ref(at(named('0'))) }))).toHaveLength(
      1,
    );
    expect(refusals(open, open)).toHaveLength(2);
  });
});
