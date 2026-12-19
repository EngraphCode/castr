import { expect, it } from 'vitest';

import { at, named } from '../../build.js';
import type { Place } from '../../types/place.js';

import { renderRefusal } from './refusal.js';
import type { Refusal } from './refusal.js';

const place: Place = { steps: ['paths', '/a/{b}', 'get'], where: { line: 3, column: 7 } };
const AT = '/paths/~1a~1{b}/get (line 3, column 7)';
const IN_A = 'the document > A';
const GET_A = { by: 'address', path: '/a', method: { method: 'get' } } as const;

it.each<[Refusal, string]>([
  [
    {
      stage: 'read',
      kind: 'NOT-READ',
      at: place,
      why: { of: 'validity', because: { says: 'missing', field: 'responses' } },
    },
    `NOT-READ: validity, at ${AT}: responses is missing`,
  ],
  [
    {
      stage: 'read',
      kind: 'NOT-READ',
      at: place,
      why: { of: 'validity', because: { says: 'wanted', kind: 'object' } },
    },
    `NOT-READ: validity, at ${AT}: an object is wanted here`,
  ],
  [
    {
      stage: 'read',
      kind: 'NOT-YET-BUILT',
      at: place,
      why: { of: { says: 'a field of', part: 'an operation' }, because: 'callbacks' },
    },
    `NOT-YET-BUILT: a field of an operation, at ${AT}: callbacks`,
  ],
  [
    {
      stage: 'read',
      kind: 'NOT-YET-BUILT',
      at: { steps: [], where: { line: 1, column: 1 } },
      why: { of: { says: 'the keyword', keyword: 'maxLength' }, because: 'it is not read here' },
    },
    'NOT-YET-BUILT: the keyword maxLength, at line 1, column 1: it is not read here',
  ],
  [
    {
      stage: 'read',
      kind: 'NOT-YET-BUILT',
      at: { steps: [], where: 'given as a value' },
      why: { of: { says: 'the type', type: 'integer' }, because: 'it is not read here' },
    },
    'NOT-YET-BUILT: the type integer, at given as a value: it is not read here',
  ],
  [
    {
      stage: 'read',
      kind: 'NOT-READ',
      at: place,
      why: { of: 'reference with no target', because: { says: 'no operation', name: 'lost' } },
    },
    `NOT-READ: reference with no target, at ${AT}: no operation is named lost`,
  ],
  [
    {
      stage: 'read',
      kind: 'UNEXPRESSIBLE',
      at: place,
      why: { of: { from: 'Zod', to: 'OpenAPI' }, because: 'a symbol' },
    },
    `UNEXPRESSIBLE: from Zod to OpenAPI, at ${AT}: a symbol`,
  ],
  [
    {
      stage: 'close',
      kind: 'NOT-YET-BUILT',
      at: { definition: at(named('A')), steps: [{ step: 'over' }, { step: 'field', name: 'b' }] },
      why: { of: 'closing an object', because: 'it stands beside a choice' },
    },
    `NOT-YET-BUILT: closing an object, at ${IN_A} > what accounts for the rest > the field b: it stands beside a choice`,
  ],
  [
    {
      stage: 'write',
      kind: 'UNEXPRESSIBLE',
      at: { definition: at(named('A')), steps: [{ step: 'branch', index: 1 }] },
      why: { of: 'numbers', because: 'no double is this number' },
    },
    `UNEXPRESSIBLE: numbers, at ${IN_A} > the branch 1: no double is this number`,
  ],
  [
    {
      stage: 'edit',
      kind: 'MAY-MATCH-TWICE',
      at: { definition: at(named('A')), steps: [] },
      why: {
        asked: { edit: 'add a response', operation: GET_A, on: { status: 'code', code: 404 } },
        branches: [0, 1],
      },
    },
    `MAY-MATCH-TWICE: add a response 404 to get /a, at ${IN_A}: a value may match both branch 0 and branch 1`,
  ],
])('a refusal in words: %j', (refusal, text) => {
  expect(renderRefusal(refusal)).toBe(text);
});
