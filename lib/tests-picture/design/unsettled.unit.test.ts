/** A construct whose effect OpenAPI does not settle is held as stated, and is said to be so. */

import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../refusals/judge.js';

import { faultsIn } from './root.js';
import type { Root } from './root.js';
import { selectOperations } from './slice/edit/select.js';
import { readDocument } from './slice/read/boundary.js';
import { readSchema } from './slice/read/schema.js';
import { readText } from './slice/read/source.js';
import { writeDocument } from './slice/write/openapi/document.js';
import { contentOfNoMediaType } from './unsettled.js';

function withContent(content: JsonValue): JsonValue {
  return {
    openapi: '3.1.0',
    info: { title: 'An API', version: '1' },
    paths: {
      '/a': {
        post: {
          operationId: 'a',
          requestBody: { content },
          responses: { '200': { description: 'Done' } },
        },
      },
      '/b': { get: { operationId: 'b', responses: { '200': { description: 'Done' } } } },
    },
  };
}

function read(source: JsonValue) {
  const node = readText(JSON.stringify(source), 'json');
  const root = node.ok ? readDocument(node.value, (one) => readSchema(node.value, one)) : node;
  if (!root.ok) {
    throw new Error('the document was refused', { cause: root.error });
  }
  return root.value;
}

describe('a body with content of no media type', () => {
  const source = withContent({});
  const root = read(source);

  it('is found from the model, where it stands, and is not recorded as well', () => {
    const [body] = root.definitions.body;

    expect(faultsIn(root)).toEqual([]);
    expect(contentOfNoMediaType(root)).toEqual([body?.id]);
    expect('unsettled' in root.record).toBe(false);
  });

  it('is written back as it was stated', () => {
    expect(writeDocument(root, () => ({ ok: true, value: {} }))).toEqual({
      ok: true,
      value: source,
    });
  });
});

describe('a construct the model cannot show', () => {
  const root = read(withContent({}));
  const [body] = root.definitions.body;
  if (body === undefined) {
    throw new Error('the document has a body');
  }
  const unsettled = [
    { of: body.id, status: 'left to its reader', construct: 'one value read as two kinds' },
  ] as const;
  const recorded: Root = { ...root, record: { ...root.record, unsettled } };

  it('is recorded, and leaves the record with the operation it was in', () => {
    const edited = (name: string) =>
      selectOperations(recorded, {
        which: 'keep',
        operations: [{ by: 'name', name }],
        unused: 'drop',
      });
    const [a, b] = [edited('a'), edited('b')];

    expect(a.ok && a.value.record.unsettled).toEqual(unsettled);
    expect(b.ok && 'unsettled' in b.value.record).toBe(false);
  });
});

it('a body with content of a media type is not found', () => {
  expect(contentOfNoMediaType(read(withContent({ 'application/json': {} })))).toEqual([]);
});
