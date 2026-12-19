import { expect, it } from 'vitest';

import type { Place } from '../../types/place.js';
import type { Rejection } from '../read/source.js';

import { renderRejection } from './refusal.js';

const place: Place = { steps: ['paths', '/a/{b}', 'get'], where: { line: 3, column: 7 } };
const AT = '/paths/~1a~1{b}/get (line 3, column 7)';

it.each<[Rejection, string]>([
  [
    { kind: 'NOT-READ', case: 'validity', place, why: { says: 'missing', field: 'responses' } },
    `NOT-READ: validity, at ${AT}: responses is missing`,
  ],
  [
    { kind: 'NOT-READ', case: 'validity', place, why: { says: 'wanted', kind: 'object' } },
    `NOT-READ: validity, at ${AT}: an object is wanted here`,
  ],
  [
    {
      kind: 'NOT-YET-BUILT',
      capability: { says: 'a field of', part: 'an operation' },
      place,
      why: 'callbacks',
    },
    `NOT-YET-BUILT: a field of an operation, at ${AT}: callbacks`,
  ],
  [
    {
      kind: 'NOT-YET-BUILT',
      capability: { says: 'the keyword', keyword: 'maxLength' },
      place: { steps: [], where: { line: 1, column: 1 } },
      why: 'it is not read here',
    },
    'NOT-YET-BUILT: the keyword maxLength, at line 1, column 1: it is not read here',
  ],
  [
    {
      kind: 'NOT-YET-BUILT',
      capability: { says: 'the type', type: 'integer' },
      place: { steps: [], where: 'given as a value' },
      why: 'it is not read here',
    },
    'NOT-YET-BUILT: the type integer, at given as a value: it is not read here',
  ],
  [
    {
      kind: 'NOT-READ',
      case: 'reference with no target',
      place,
      why: { says: 'no operation', name: 'lost' },
    },
    `NOT-READ: reference with no target, at ${AT}: no operation is named lost`,
  ],
  [
    { kind: 'UNEXPRESSIBLE', from: 'Zod', to: 'OpenAPI', place, why: 'a symbol' },
    `UNEXPRESSIBLE: from Zod to OpenAPI, at ${AT}: a symbol`,
  ],
])('a rejection in words: %j', (rejection, text) => {
  expect(renderRejection(rejection)).toBe(text);
});
