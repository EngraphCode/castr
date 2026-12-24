import { describe, expect, expectTypeOf, it } from 'vitest';

import { boundariesOf, parametersInForce, pathsSaidTwice } from '../../boundaries.js';
import type { ApiPath, Boundaries, Header, PathItem, Use } from '../../boundary.js';
import {
  address,
  byShape,
  described,
  item,
  method,
  operation,
  parameter,
  use,
} from '../../build-boundary.js';
import { DOCUMENT, NUMBER, STRING, at } from '../../build.js';
import { constantOf } from '../../exact.js';
import type { DefinitionId, Step } from '../../model.js';
import { faultsIn } from '../../root.js';
import type { Defined, Definitions, Root } from '../../root.js';
import { readDocument } from '../../slice/read/boundary.js';
import { readText } from '../../slice/read/source.js';
import { writeDocument } from '../../slice/write/openapi/document.js';
import { owedIn } from '../kinds.js';

import { PLACES_AND_ABSENCES } from './places-and-absences.js';

const NOTHING: Definitions = {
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

const MEDIA: readonly Step[] = [
  { step: 'body' },
  {
    step: 'media',
    range: { type: 'multipart', subtype: 'form-data', parameters: new Map() },
  },
];

const X_SIZE: Step = { step: 'header', name: 'X-Size' };

function inMedia(...steps: readonly Step[]): DefinitionId {
  return { resource: DOCUMENT, place: [...MEDIA, ...steps] };
}

/** The faults of a description that defines these things and has no paths. */
function faultsOf(definitions: Partial<Definitions>): readonly string[] {
  return faultsIn(rootOf(definitions)).map(({ fault }) => fault);
}

function rootOf(definitions: Partial<Definitions>, paths: readonly ApiPath[] = []): Root {
  return {
    entry: {
      entry: 'api',
      api: {
        title: 'An API',
        version: '1',
        servers: [],
        security: [],
        tags: [],
        paths,
        webhooks: new Map(),
        informationExtensions: new Map(),
        componentsExtensions: new Map(),
        pathsExtensions: new Map(),
        extensions: new Map(),
      },
    },
    definitions: { ...NOTHING, ...definitions },
    resources: [{ id: DOCUMENT, dynamicAnchors: new Map() }],
    record: { written: [], places: [], closed: [], ignored: [], unsaid: [] },
  };
}

function header(shape: Header['carried'] & { readonly by: 'shape' }): Header {
  return {
    required: false,
    deprecated: false,
    carried: shape,
    examples: new Map(),
    extensions: new Map(),
  };
}

const STYLED = { style: 'simple', explode: false, reserved: false } as const;

function read(fields: object): Pick<Root, 'entry' | 'definitions'> {
  const text = JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'An API', version: '1' },
    ...fields,
  });
  const source = readText(text, 'json');
  const root = source.ok
    ? readDocument(source.value, () => ({ ok: true, value: STRING, places: [] }))
    : source;
  if (!root.ok) {
    throw new Error(JSON.stringify(root.error));
  }
  const { entry, definitions } = root.value;
  return { entry, definitions };
}

describe('P8n: places and absences', () => {
  it('owes nothing', () => {
    expect(owedIn(PLACES_AND_ABSENCES)).toEqual([]);
  });
});

describe('places told apart', () => {
  const headers = (...places: readonly (readonly Step[])[]): Definitions['header'] =>
    places.map((place) => ({
      id: inMedia(...place),
      aliases: [],
      is: header({ by: 'shape', shape: STRING, styled: STYLED }),
    }));
  const ofPart = (name: string): readonly Step[] => [
    { step: 'encoding' },
    { step: 'field', name },
    X_SIZE,
  ];
  const ofItem = (index: number): readonly Step[] => [
    { step: 'encoding' },
    { step: 'position', index },
    X_SIZE,
  ];
  const ofTheRest: readonly Step[] = [{ step: 'encoding' }, { step: 'after' }, X_SIZE];
  const within: readonly Step[] = [{ step: 'encoding' }, { step: 'field', name: 'photo' }];

  it('are those of one header name on each of the encodings of a body', () => {
    expect(
      faultsOf({
        header: headers(ofPart('photo'), ofPart('sound'), ofItem(0), ofItem(1), ofTheRest, [
          ...within,
          ...ofItem(0),
        ]),
      }),
    ).toEqual([]);
    expect(faultsOf({ header: headers(ofPart('photo'), ofPart('photo')) })).toEqual([
      'defined twice',
    ]);
  });

  it('are the shape of a whole content, and the shape of each of its values', () => {
    const shapes = (...places: readonly (readonly Step[])[]): Definitions['shape'] =>
      places.map((place) => ({ id: inMedia(...place), aliases: [], is: STRING }));

    expect(faultsOf({ shape: shapes([], [{ step: 'each' }]) })).toEqual([]);
    expect(faultsOf({ shape: shapes([{ step: 'each' }], [{ step: 'each' }]) })).toEqual([
      'defined twice',
    ]);
  });
});

/**
 * `/{id}/get-item-defined-path-param` of openapi-typescript's `generate-params-test.yaml`: a
 * reference to another item, with words and a parameter beside it.
 */
describe('a path item that takes in another, and says something beside it', () => {
  const PATH = address('/', { variable: 'id' }, '/get-item-defined-path-param');
  const AT_PATH = at({ step: 'path', path: PATH });
  const GET_ITEM = { step: 'part', kind: 'path-item', name: 'GetItemOperation' } as const;
  const OTHER = at(GET_ITEM);
  const GET = at(GET_ITEM, { step: 'method', method: method('get') });
  const ID = at({ step: 'path', path: PATH }, { step: 'parameter', name: 'id', location: 'path' });
  const FROM_OTHER = { kind: 'path-item', target: { state: 'resolved', to: OTHER } } as const;

  const theItem = (more: Partial<PathItem>): Boundaries =>
    described({ paths: [{ path: PATH, item: use('path-item', AT_PATH) }] }, [
      [
        AT_PATH,
        item({
          from: FROM_OTHER,
          description: 'Remote Ref',
          parameters: [use('parameter', ID)],
          ...more,
        }),
      ],
      [ID, parameter('id', 'path', byShape(NUMBER, 'path'))],
      [OTHER, item({ operations: [{ method: method('get'), operation: use('operation', GET) }] })],
      [GET, operation()],
    ]);

  it('has the operations of the other, each with the parameters of its own', () => {
    const model = theItem({});
    const boundaries = boundariesOf(model);

    expect(boundaries).toEqual([
      { path: PATH, method: method('get'), item: AT_PATH, operation: GET },
    ]);
    expect(
      boundaries.flatMap((one) => parametersInForce(model, one)).map(({ name }) => name),
    ).toEqual(['id']);
  });

  it('says which fields both give, and where, for OpenAPI leaves undefined what they mean', () => {
    const OWN = at({ step: 'path', path: PATH }, { step: 'method', method: method('get') });
    const shared = {
      description: 'An item',
      servers: [],
      parameters: [use('parameter', ID)],
      extensions: new Map([['x-owner', constantOf('a')]]),
    };
    const both = described({ paths: [{ path: PATH, item: use('path-item', AT_PATH) }] }, [
      [
        AT_PATH,
        item({
          ...shared,
          from: FROM_OTHER,
          operations: [{ method: method('get'), operation: use('operation', OWN) }],
        }),
      ],
      [ID, parameter('id', 'path', byShape(NUMBER, 'path'))],
      [
        OTHER,
        item({
          ...shared,
          summary: 'Said by the other alone',
          operations: [{ method: method('get'), operation: use('operation', GET) }],
        }),
      ],
      [GET, operation()],
      [OWN, operation()],
    ]);

    expect(pathsSaidTwice(both)).toEqual([
      { of: AT_PATH, twice: { field: 'description' } },
      { of: AT_PATH, twice: { field: 'servers' } },
      { of: AT_PATH, twice: { field: 'parameters' } },
      { of: AT_PATH, twice: { field: 'method', method: method('get') } },
      { of: AT_PATH, twice: { field: 'extension', name: 'x-owner' } },
    ]);
    expect(boundariesOf(both).map(({ operation: one }) => one)).toEqual([OWN]);
  });

  it('gives no field twice where each gives its own', () => {
    expect(pathsSaidTwice(theItem({}))).toEqual([]);
  });

  const taking = (id: DefinitionId, to: DefinitionId, more = {}): Defined<'path-item'> => ({
    id,
    aliases: [],
    is: {
      from: { kind: 'path-item', target: { state: 'resolved', to } },
      parameters: [],
      operations: [],
      extensions: new Map(),
      ...more,
    },
  });
  const plain: Defined<'path-item'> = {
    id: OTHER,
    aliases: [],
    is: { parameters: [], operations: [], extensions: new Map() },
  };

  it('is one value for one meaning: with nothing beside it, the path uses the other itself', () => {
    const words = { description: 'Remote Ref' };

    expect(faultsOf({ 'path-item': [taking(AT_PATH, OTHER, words), plain] })).toEqual([]);
    expect(faultsOf({ 'path-item': [taking(AT_PATH, OTHER), plain] })).toEqual([
      'nothing beside another item',
    ]);
    expectTypeOf<Use<'path-item'>['instead']>().toEqualTypeOf<undefined>();
  });

  it('must be there, and is never itself', () => {
    const words = { description: 'Remote Ref' };

    expect(faultsOf({ 'path-item': [taking(AT_PATH, OTHER, words)] })).toEqual(['dangling']);
    expect(
      faultsOf({ 'path-item': [taking(AT_PATH, OTHER, words), taking(OTHER, AT_PATH, words)] }),
    ).toEqual(['takes itself in', 'takes itself in']);
  });

  it('is refused by the writer of OpenAPI, where it stands', () => {
    const root = rootOf({ 'path-item': [taking(AT_PATH, OTHER, { description: 'x' }), plain] }, [
      {
        path: PATH,
        item: { edge: { kind: 'path-item', target: { state: 'resolved', to: AT_PATH } } },
      },
    ]);
    const written = writeDocument(root, () => ({ ok: true, value: {} }));

    expect(written.ok ? [] : written.error).toContainEqual(
      expect.objectContaining({
        kind: 'NOT-YET-BUILT',
        why: { of: 'what is said of a path', because: 'from' },
      }),
    );
  });
});

describe('what is absent is told apart from what is empty', () => {
  it('a description with no paths, and one with empty paths', () => {
    const none = read({ components: {} });
    const empty = read({ components: {}, paths: {} });

    expect(none.entry).not.toHaveProperty('api.paths');
    expect(empty.entry).toHaveProperty('api.paths', []);
  });

  it('an operation that states no responses, and one whose responses are empty, which is refused', () => {
    const having = (get: object): unknown =>
      read({ paths: { '/a': { get } } }).definitions.operation[0]?.is;

    expect(having({})).not.toHaveProperty('responses');
    expect(() => having({ responses: {} })).toThrow('the responses hold no response');
  });
});
