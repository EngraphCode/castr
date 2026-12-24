/**
 * Every stage refuses in one form: which stage, what kind, where, and why. A refusal inside
 * the rule for what is left over says which of the rule's shapes it is in.
 */

import { expect, it } from 'vitest';

import { at, named, NONE, object, ref } from '../build.js';
import type { Field, Shape, Step } from '../model.js';
import type { Root } from '../root.js';

import { closeObjects } from './close.js';
import { addProperty } from './edit/add-property.js';
import { selectOperations } from './edit/select.js';
import { readDocument } from './read/boundary.js';
import { readSchema } from './read/schema.js';
import { readText } from './read/source.js';
import type { Result } from './result.js';
import { renderRefusal } from './render/refusal.js';
import type { Refusal } from './render/refusal.js';
import { writeJsonSchemas } from './write/json-schema/document.js';

const A = at(named('A'));
const STRING = { type: 'string' };

/** One operation, whose response is the schema named A. */
const SOURCE = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'One form', version: '1' },
  paths: {
    '/a': {
      get: {
        operationId: 'a',
        responses: {
          200: {
            description: 'A',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/A' } } },
          },
        },
      },
    },
  },
  components: { schemas: { A: { type: 'object', properties: { a: STRING } } } },
});

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('the document is refused');
  }
  return result.value;
}

const DOCUMENT = given(readText(SOURCE, 'json'));
const ROOT = given(readDocument(DOCUMENT, (node) => readSchema(node, DOCUMENT)));

/** The document, with the schema named A as this. */
function having(is: Shape): Root {
  const shape = [{ id: A, aliases: [], is }];
  return { ...ROOT, definitions: { ...ROOT.definitions, shape } };
}

function refusalsOf(result: Result<unknown, readonly Refusal[]>): readonly Refusal[] {
  return result.ok ? [] : result.error;
}

const EVERY: Shape = { kind: 'every' };
const LOOSE = object({});
const CLOSED = object({ rest: NONE });
const RESPONSE = {
  operation: { by: 'name', name: 'a' },
  on: { status: 'code', code: 200 },
  mediaType: 'application/json',
} as const;
const PROPERTY = {
  name: 'b',
  field: { presence: 'optional', shape: CLOSED },
  referenced: 'every use',
} as const;

const REFUSED = {
  read: () => readText('{', 'json'),
  close: () => closeObjects(having({ kind: 'not', of: LOOSE })),
  write: () => writeJsonSchemas(having(LOOSE)),
  edit: () => addProperty(having(EVERY), RESPONSE, PROPERTY),
} satisfies Readonly<Record<Refusal['stage'], () => Result<unknown, readonly Refusal[]>>>;

it.each(Object.entries(REFUSED))('the stage that %s refuses in the one form', (stage, refuse) => {
  const refusals = refusalsOf(refuse());

  expect(refusals).not.toEqual([]);
  for (const refusal of refusals) {
    expect(Object.keys(refusal).sort()).toEqual(['at', 'kind', 'stage', 'why']);
    expect(refusal.stage).toBe(stage);
    expect(renderRefusal(refusal)).toContain(refusal.kind);
  }
});

it('an edit that finds no operation refuses in the one form, at the document itself', () => {
  const operation = { by: 'name', name: 'lost' } as const;
  const asked = { which: 'keep', operations: [operation], unused: 'drop' } as const;

  expect(refusalsOf(selectOperations(ROOT, asked))).toEqual([
    {
      stage: 'edit',
      kind: 'UNKNOWN-OPERATION',
      at: { definition: { resource: A.resource, place: [] }, steps: [] },
      why: { asked: { edit: 'select operations' }, operation },
    },
  ]);
});

const INSIDE: readonly (readonly [Step, Shape])[] = [
  [{ step: 'over' }, { kind: 'rest-of', over: LOOSE, items: NONE }],
  [{ step: 'keys' }, { kind: 'rest-of', over: EVERY, keys: LOOSE }],
  [{ step: 'items' }, { kind: 'rest-of', over: EVERY, items: LOOSE }],
];

it.each(INSIDE)('closing, inside a rule for what is left over, says where: %j', (step, shape) => {
  const refusals = refusalsOf(closeObjects(having(shape)));

  expect(refusals).toMatchObject([{ stage: 'close', at: { definition: A, steps: [step] } }]);
});

it('writing, inside a rule for what is left over, says where', () => {
  const field: Field = { presence: 'optional', shape: LOOSE };
  const over = object({ fields: new Map([['a', field]]) });

  expect(refusalsOf(writeJsonSchemas(having({ kind: 'rest-of', over, keys: NONE })))).toMatchObject(
    [{ stage: 'write', at: { definition: A, steps: [{ step: 'over' }, { step: 'field' }] } }],
  );
});

it.each([
  ['over', { kind: 'rest-of', over: ref(A) }],
  ['keys', { kind: 'rest-of', over: EVERY, keys: ref(A) }],
  ['items', { kind: 'rest-of', over: EVERY, items: ref(A) }],
] satisfies readonly (readonly [string, Shape])[])(
  'editing, inside a rule for what is left over, says where: %s',
  (step, is) => {
    const id = at(named('B'));
    const root = having(CLOSED);
    const shape = [...root.definitions.shape, { id, aliases: [], is }];
    const both = { ...root, definitions: { ...root.definitions, shape } };

    expect(refusalsOf(addProperty(both, RESPONSE, PROPERTY))).toMatchObject([
      { stage: 'edit', kind: 'NOT-YET-BUILT', at: { definition: id, steps: [{ step }] } },
    ]);
  },
);
