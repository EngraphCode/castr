/**
 * The cases where a source connects two things by a bare name, as values: A8, A9, A16, A18 and
 * A20. In the model each name that leads to a thing is an edge to it.
 */

import { STRING, all, at, fields, named, object, ofObjects, ref } from '../build.js';
import { NOTHING, address, method, on } from '../build-boundary.js';
import { constantOf } from '../exact.js';
import type { DefinitionId, Shape } from '../model.js';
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

type ToShape = Extract<Shape, { readonly kind: 'reference' }>;

const to = (name: string): ToShape => ({
  kind: 'reference',
  edge: { target: { state: 'resolved', to: at(named(name)) } },
});

/** A8. Connections made by name: a requirement, a tag and a link. */
const PETS = getAt({ step: 'path', path: address('/pets') });
const API_KEY = at(filed('scheme', 'apiKey'));
const PETS_TAG = at(filed('tag', 'pets'));
const NEXT: DefinitionId = {
  ...PETS.ok,
  place: [...PETS.ok.place, { step: 'follow', name: 'next' }],
};

export const A8: Root = describing(
  {
    security: [[{ scheme: edge('scheme', API_KEY), asks: [] }]],
    tags: [use('tag', PETS_TAG)],
    paths: [path('/pets', PETS.item)],
  },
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
        name: 'listPets',
        tags: [edge('tag', PETS_TAG)],
        responses: [{ on: on(200), response: use('response', PETS.ok) }],
      }),
    ],
    response: [one(PETS.ok, { ...OK, follows: new Map([['next', use('follow', NEXT)]]) })],
    follow: [
      one(NEXT, { operation: edge('operation', PETS.get), parameters: [], extensions: NOTHING }),
    ],
    scheme: [
      one(API_KEY, {
        deprecated: false,
        by: { scheme: 'key', name: 'k', location: 'header' },
        extensions: NOTHING,
      }),
    ],
    tag: [one(PETS_TAG, { name: 'pets', extensions: NOTHING })],
  },
);

/** A9. A discriminator, with and without a mapping. */
const ANIMAL = object({ fields: fields({ kind: STRING }, ['kind']) });

export const A9: Root = describing(
  {},
  {
    shape: [
      one(at(named('Pet')), {
        kind: 'said',
        said: {
          discriminator: {
            key: 'kind',
            mapping: new Map([['hound', to('Dog')]]),
            extensions: NOTHING,
          },
        },
        of: { kind: 'one', of: [to('Cat'), to('Dog')] },
      }),
      one(at(named('Cat')), ANIMAL),
      one(at(named('Dog')), ANIMAL),
    ],
  },
);

/** A16. A discriminator on a parent, with a default. */
export const A16: Root = describing(
  {},
  {
    shape: [
      one(at(named('Pet')), {
        kind: 'said',
        said: {
          discriminator: {
            key: 'petType',
            mapping: NOTHING,
            otherwise: to('OtherPet'),
            extensions: NOTHING,
          },
        },
        of: object({ fields: fields({ petType: STRING }) }),
      }),
      one(
        at(named('Cat')),
        all(
          to('Pet'),
          ofObjects({
            fields: fields({ petType: { kind: 'values', values: [constantOf('Cat')] } }, [
              'petType',
            ]),
          }),
        ),
      ),
      one(at(named('OtherPet')), all(to('Pet'))),
    ],
  },
);

/** A18. More connections made by name: a template, a link's parameter and a tag's parent. */
const FILE_PATH = address('/files/', { variable: 'name' }, '.', { variable: 'ext' });
const FILE = getAt({ step: 'path', path: FILE_PATH });
const CATS_TAG = at(filed('tag', 'cats'));
const SAME: DefinitionId = {
  ...FILE.ok,
  place: [...FILE.ok.place, { step: 'follow', name: 'same' }],
};
const VARIABLES = ['name', 'ext'].map((name) => ({
  name,
  id: {
    ...FILE.get,
    place: [...FILE.get.place, { step: 'parameter', name, location: 'path' } as const],
  },
}));

export const A18: Root = describing(
  {
    tags: [use('tag', CATS_TAG), use('tag', PETS_TAG)],
    paths: [path('/files/{name}.{ext}', FILE.item, FILE_PATH)],
  },
  {
    'path-item': [
      one(FILE.item, {
        ...ITEM,
        operations: [{ method: method('get'), operation: use('operation', FILE.get) }],
      }),
    ],
    operation: [
      one(FILE.get, {
        ...OPERATION,
        name: 'getFile',
        parameters: VARIABLES.map(({ id }) => use('parameter', id)),
        responses: [{ on: on(200), response: use('response', FILE.ok) }],
      }),
    ],
    parameter: VARIABLES.map(({ name, id }) =>
      one<'parameter'>(id, {
        ...PARAMETER,
        name,
        location: 'path',
        required: true,
        carried: {
          by: 'shape',
          shape: STRING,
          styled: { style: 'simple', explode: false, reserved: false },
        },
      }),
    ),
    response: [one(FILE.ok, { ...OK, follows: new Map([['same', use('follow', SAME)]]) })],
    follow: [
      one(SAME, {
        operation: edge('operation', FILE.get),
        parameters: [
          {
            name: 'name',
            location: 'path',
            value: {
              passed: 'runtime',
              value: { from: 'request', part: { of: 'path', name: 'name' } },
            },
          },
        ],
        extensions: NOTHING,
      }),
    ],
    tag: [
      one(CATS_TAG, { name: 'cats', parent: edge('tag', PETS_TAG), extensions: NOTHING }),
      one(PETS_TAG, { name: 'pets', extensions: NOTHING }),
    ],
  },
);

/** A20. Where a Zod schema's name comes from: its registry. One object met twice is two edges. */
const NAME = at(named('Name'));

export const A20: Root = {
  ...describing(
    {},
    {
      shape: [
        one(
          at(),
          object({
            fields: fields({ first: ref(NAME), last: ref(NAME) }, ['first', 'last']),
            rest: 'dropped',
          }),
        ),
        one(NAME, STRING),
      ],
    },
  ),
  entry: { entry: 'shape', at: at() },
};
