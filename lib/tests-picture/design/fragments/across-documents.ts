/**
 * The cases of more than one document, resource or kind, as values: A7, A15, A17 and A19.
 */

import {
  DOCUMENT,
  EVERY,
  STRING,
  at,
  fields,
  filedAs,
  identified,
  inResource,
  named,
  object,
  ofObjects,
  ref,
} from '../build.js';
import { NOTHING, address, method, on, range } from '../build-boundary.js';
import type { DefinitionId, Step } from '../model.js';
import type { Root } from '../root.js';

import {
  ITEM,
  OK,
  OK_ANSWER,
  OPERATION,
  describing,
  edge,
  filed,
  getAt,
  one,
  path,
  use,
} from './build.js';

/** A7. A reference into another document, which is here with the one schema it is asked for. */
const PETS = getAt({ step: 'path', path: address('/pets') });
const JSON_MEDIA = range('application', 'json');
const MEDIA: DefinitionId = {
  ...PETS.ok,
  place: [...PETS.ok.place, { step: 'media', range: JSON_MEDIA }],
};
const SCHEMAS = identified('./schemas.json');
const OTHER_PET = { resource: SCHEMAS, place: [named('Pet')] };

export const A7: Root = {
  ...describing(
    { paths: [path('/pets', PETS.item)] },
    {
      shape: [one(OTHER_PET, object({}))],
      'path-item': [
        one(PETS.item, {
          ...ITEM,
          operations: [{ method: method('get'), operation: use('operation', PETS.get) }],
        }),
      ],
      operation: [
        one(PETS.get, {
          ...OPERATION,
          responses: [{ on: on(200), response: use('response', PETS.ok) }],
        }),
      ],
      response: [
        one(PETS.ok, { ...OK, content: [{ range: JSON_MEDIA, media: use('media', MEDIA) }] }),
      ],
      media: [one(MEDIA, { whole: ref(OTHER_PET), examples: NOTHING, extensions: NOTHING })],
    },
    [DOCUMENT, SCHEMAS],
  ),
  documents: { made: 'of several', entry: { is: DOCUMENT }, others: [{ is: SCHEMAS }] },
};

/**
 * A15. A schema that is its own resource inside a description, in a dialect of its own. What its
 * dialect ignores is not here, and the name it is filed under is a name of the resource's root.
 */
const LEGACY = inResource('https://example.com/legacy');
const N = inResource('https://example.com/legacy', named('N'));

export const A15: Root = describing(
  {},
  {
    shape: [
      one(
        LEGACY,
        ofObjects({
          fields: fields({
            n: ref(N),
            o: {
              kind: 'reference',
              edge: {
                target: {
                  state: 'undeclared',
                  called: { by: 'reference', reference: 'https://example.com/owner' },
                },
              },
            },
          }),
        }),
        filedAs('Legacy'),
      ),
      one(N, STRING),
    ],
  },
  [DOCUMENT, LEGACY.resource],
);

/**
 * A17. A name resolved from the entry document, as the text recommends. A reader may take the
 * scheme of the document the name is in, so the record says the operation's effect is open.
 */
const OTHER = identified('other.json');
const inOther = (...place: Step[]): DefinitionId => ({ resource: OTHER, place });
const S: Step = filed('scheme', 'S');
const ITEM_FOO: Step = filed('path-item', 'Foo');
const GET: Step = { step: 'method', method: method('get') };
const FOO = inOther(ITEM_FOO);
const FOO_GET = inOther(ITEM_FOO, GET);
const FOO_OK = inOther(ITEM_FOO, GET, OK_ANSWER);

const A17_STATED = describing(
  { paths: [path('/foo', FOO)] },
  {
    'path-item': [
      one(FOO, {
        ...ITEM,
        operations: [{ method: method('get'), operation: use('operation', FOO_GET) }],
      }),
    ],
    operation: [
      one(FOO_GET, {
        ...OPERATION,
        security: [[{ scheme: edge('scheme', at(S)), asks: [] }]],
        responses: [{ on: on(200), response: use('response', FOO_OK) }],
      }),
    ],
    response: [one(FOO_OK, OK)],
    scheme: [
      one(at(S), {
        deprecated: false,
        by: { scheme: 'http', name: 'bearer' },
        extensions: NOTHING,
      }),
      one(inOther(S), {
        deprecated: false,
        by: { scheme: 'http', name: 'basic' },
        extensions: NOTHING,
      }),
    ],
  },
  [DOCUMENT, OTHER],
);

export const A17: Root = {
  ...A17_STATED,
  documents: { made: 'of several', entry: { is: DOCUMENT }, others: [{ is: OTHER }] },
  record: {
    ...A17_STATED.record,
    unsettled: [{ of: FOO_GET, construct: 'a name used outside the entry' }],
  },
};

/** A19. One value read as two kinds: two things of one place, and the record says so. */
const E = at(named('E'));
const A19_STATED = describing(
  { paths: [path('/x', E)] },
  { shape: [one(E, EVERY)], 'path-item': [one(E, ITEM)] },
);

export const A19: Root = {
  ...A19_STATED,
  record: {
    ...A19_STATED.record,
    unsettled: [{ of: E, construct: 'one value read as two kinds' }],
  },
};
