/**
 * The cases where a source refers to a thing by its address, as values: A1, A2, A3, A10, A12
 * and A13. Each value is what a reader of the fragment would build.
 */

import { STRING, all, at, fields, named, object, ref } from '../build.js';
import { NOTHING, address, method, on, range } from '../build-boundary.js';
import { constantOf } from '../exact.js';
import type { Carried } from '../boundary.js';
import type { Shape, Step } from '../model.js';
import type { Root } from '../root.js';

import {
  ITEM,
  OK,
  OPERATION,
  PARAMETER,
  describing,
  edge,
  filed,
  getAt,
  one,
  path,
  use,
} from './build.js';

const PETS = getAt({ step: 'path', path: address('/pets') });
const LIMIT = at(filed('parameter', 'Limit'));
const WHOLE_NUMBER: Shape = { kind: 'by-kind', kinds: { number: { whole: true } } };
const JSON_MEDIA = range('application', 'json');

const inQuery = (shape: Shape): Carried => ({
  by: 'shape',
  shape,
  styled: { style: 'form', explode: true, reserved: false },
});

/** A1. A reference to a named schema. */
const PET = at(named('Pet'));
const PERSON = at(named('Person'));

export const A1: Root = describing(
  {},
  {
    shape: [
      one(PET, object({ fields: fields({ owner: ref(PERSON) }) })),
      one(PERSON, { kind: 'by-kind', kinds: { object: { rest: 'unstated' } } }),
    ],
  },
);

/** A2. A reference to each other kind of named thing. */
const FOUND = at(filed('response', 'Pets'));

export const A2: Root = describing(
  { paths: [path('/pets', PETS.item)] },
  {
    'path-item': [
      one(PETS.item, {
        ...ITEM,
        operations: [{ method: method('get'), operation: use('operation', PETS.get) }],
      }),
    ],
    operation: [
      one(PETS.get, {
        ...OPERATION,
        parameters: [use('parameter', LIMIT)],
        responses: [{ on: on(200), response: use('response', FOUND) }],
      }),
    ],
    parameter: [
      one(LIMIT, {
        ...PARAMETER,
        name: 'limit',
        location: 'query',
        required: false,
        carried: inQuery(WHOLE_NUMBER),
      }),
    ],
    response: [one(FOUND, OK)],
  },
);

/** A3. A path item given by reference: the path uses it where it is filed, and has none. */
const NAMED: Step = filed('path-item', 'Pets');
const FILED = getAt(NAMED);

export const A3: Root = describing(
  { paths: [path('/pets', FILED.item)] },
  {
    'path-item': [
      one(FILED.item, {
        ...ITEM,
        operations: [{ method: method('get'), operation: use('operation', FILED.get) }],
      }),
    ],
    operation: [
      one(FILED.get, {
        ...OPERATION,
        responses: [{ on: on(200), response: use('response', FILED.ok) }],
      }),
    ],
    response: [one(FILED.ok, OK)],
  },
);

/** A10. A name the target cannot write. */
export const A10: Root = describing(
  {},
  {
    shape: [
      one(at(named('pet.v2-draft')), {
        kind: 'by-kind',
        kinds: { object: { rest: 'unstated' } },
      }),
      one(at(named('class')), STRING),
    ],
  },
);

/** A12. Three kinds of reference, and what stands beside each. */
const T = at(named('T'));
const CONTENT: Step = { step: 'media', range: JSON_MEDIA };
const MEDIA = { ...PETS.ok, place: [...PETS.ok.place, CONTENT] };

export const A12: Root = describing(
  { paths: [path('/pets', PETS.item)] },
  {
    shape: [one(T, { kind: 'said', said: { description: 'there' }, of: STRING })],
    'path-item': [
      one(PETS.item, {
        ...ITEM,
        operations: [{ method: method('get'), operation: use('operation', PETS.get) }],
      }),
    ],
    operation: [
      one(PETS.get, {
        ...OPERATION,
        parameters: [
          // `x-a` beside this reference is ignored: the text gives it no meaning here.
          { edge: edge('parameter', LIMIT), instead: { description: 'Page size for this list' } },
        ],
        responses: [{ on: on(200), response: use('response', PETS.ok) }],
      }),
    ],
    parameter: [
      one(LIMIT, {
        ...PARAMETER,
        name: 'limit',
        location: 'query',
        description: 'Page size',
        required: false,
        carried: inQuery(WHOLE_NUMBER),
      }),
    ],
    response: [
      one(PETS.ok, { ...OK, content: [{ range: JSON_MEDIA, media: use('media', MEDIA) }] }),
    ],
    media: [
      one(MEDIA, {
        whole: {
          kind: 'said',
          said: { description: 'here', extensions: new Map([['x-a', constantOf(1)]]) },
          of: all(ref(T)),
        },
        examples: NOTHING,
        extensions: NOTHING,
      }),
    ],
  },
);

/** A13. A reference to a place that has no name: what is there is made a definition. */
const ONE_PET = getAt({ step: 'path', path: address('/pets/', { variable: 'id' }) });
const ID = {
  ...ONE_PET.get,
  place: [...ONE_PET.get.place, { step: 'parameter', name: 'id', location: 'path' } as const],
};
const SELF = {
  ...ONE_PET.ok,
  place: [...ONE_PET.ok.place, { step: 'follow', name: 'self' } as const],
};
const ONE_MEDIA = { ...ONE_PET.ok, place: [...ONE_PET.ok.place, CONTENT] };
const OWNER = at(named('Pet'), { step: 'field', name: 'owner' });

export const A13: Root = describing(
  { paths: [path('/pets/{id}', ONE_PET.item, address('/pets/', { variable: 'id' }))] },
  {
    shape: [one(PET, object({ fields: fields({ owner: ref(OWNER) }) })), one(OWNER, STRING)],
    'path-item': [
      one(ONE_PET.item, {
        ...ITEM,
        operations: [{ method: method('get'), operation: use('operation', ONE_PET.get) }],
      }),
    ],
    operation: [
      one(ONE_PET.get, {
        ...OPERATION,
        parameters: [use('parameter', ID)],
        responses: [{ on: on(200), response: use('response', ONE_PET.ok) }],
      }),
    ],
    parameter: [
      one(ID, {
        ...PARAMETER,
        name: 'id',
        location: 'path',
        required: true,
        carried: {
          by: 'shape',
          shape: STRING,
          styled: { style: 'simple', explode: false, reserved: false },
        },
      }),
    ],
    response: [
      one(ONE_PET.ok, {
        ...OK,
        content: [{ range: JSON_MEDIA, media: use('media', ONE_MEDIA) }],
        follows: new Map([['self', use('follow', SELF)]]),
      }),
    ],
    media: [one(ONE_MEDIA, { whole: ref(OWNER), examples: NOTHING, extensions: NOTHING })],
    follow: [
      one(SELF, {
        operation: edge('operation', ONE_PET.get),
        parameters: [],
        extensions: NOTHING,
      }),
    ],
  },
);
