/**
 * Each schema comes back as its source said it, and one that Castr closed says so.
 */

import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../../../../refusals/judge.js';
import type { Root } from '../../../root.js';
import { closeObjects } from '../../close.js';
import { readDocument } from '../../read/boundary.js';
import { readSchema } from '../../read/schema.js';
import { readText } from '../../read/source.js';
import type { Result } from '../../result.js';

import { writeDocument } from './document.js';
import { schemasOf } from './schema.js';

type Schema = Readonly<Record<string, JsonValue>>;

function given<T, E>(result: Result<T, E>): T {
  if (!result.ok) {
    throw new Error(JSON.stringify(result.error));
  }
  return result.value;
}

const AWKWARD = 'error.BAD/REQUEST~';

function documentOf(it: Schema): JsonValue {
  return {
    openapi: '3.1.0',
    info: { title: 'An API', version: '1' },
    paths: {},
    components: { schemas: { it, [AWKWARD]: { type: 'string' } } },
  };
}

function read(document: JsonValue): Root {
  const source = given(readText(JSON.stringify(document), 'json'));
  return given(readDocument(source, (node) => readSchema(node, source)));
}

function written(root: Root): JsonValue {
  return given(writeDocument(root, schemasOf(root)));
}

const OPEN = { type: 'object', properties: { a: { type: 'string' } }, required: ['a'] };
const SHUT = { ...OPEN, additionalProperties: false };

describe('a schema comes back as it was said', () => {
  it.each<[string, Schema]>([
    ['one of two types', { type: ['string', 'null'] }],
    ['one text', { type: 'string', const: 'a' }],
    ['one of some texts', { type: 'string', enum: ['b', 'a'] }],
    [
      'any keys of one shape',
      {
        type: 'object',
        propertyNames: { type: 'string' },
        additionalProperties: { type: 'number', maximum: 2.5 },
      },
    ],
    [
      'any keys, by a schema of their names that says nothing',
      { type: 'object', propertyNames: {}, additionalProperties: { type: 'number' } },
    ],
    [
      'a reference',
      { type: 'array', items: { $ref: '#/components/schemas/error.BAD~1REQUEST~0' } },
    ],
    ['words', { title: 'T', description: 'D', default: 'x', type: 'string', format: 'uri' }],
    ['an object with no policy', OPEN],
    ['one with no policy, inside another', { ...SHUT, properties: { a: OPEN } }],
    ['one with no policy, beside closed branches', { type: 'object', oneOf: [SHUT, SHUT] }],
    ['a choice whose branches have no policy', { type: 'object', anyOf: [OPEN, OPEN] }],
  ])('%s', (_what, schema) => {
    const document = documentOf(schema);

    expect(written(read(document))).toEqual(document);
  });
});

it('a closure that was supplied is written, and the object beside closed branches as it was', () => {
  const beside = { type: 'object', oneOf: [SHUT, { ...OPEN, additionalProperties: false }] };
  const { root, places } = given(closeObjects(read(documentOf({ type: 'array', items: OPEN }))));

  expect(places).toHaveLength(1);
  expect(written(root)).toEqual(documentOf({ type: 'array', items: SHUT }));
  expect(written(given(closeObjects(read(documentOf(beside)))).root)).toEqual(documentOf(beside));
});
