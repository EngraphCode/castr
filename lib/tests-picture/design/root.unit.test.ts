/**
 * The joined root: one value holds a whole document, and an edge that reaches nothing of
 * its kind is found wherever it stands.
 */

import { describe, it, expect } from 'vitest';

import {
  DOCUMENT,
  EVERY,
  NONE,
  NUMBER,
  STRING,
  array,
  at,
  identified,
  fields,
  inResource,
  named,
  object,
  ref,
} from './build.js';
import { NOTHING, address, method, on, range } from './build-boundary.js';
import type { Bare, DefinitionId, Edge, MediaRange, ResourceId, Shape } from './model.js';
import { danglingEdges, definitionAt, faultsIn } from './root.js';
import type {
  Defined,
  Definitions,
  EdgeTo,
  Kind,
  Root,
  RootApi,
  RootCarried,
  RootContent,
  RootHeader,
  RootMedia,
  RootOperation,
  UseOf,
} from './root.js';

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

const API: RootApi = {
  title: 'An API',
  version: '1',
  servers: [{ address: address('/'), variables: NOTHING, extensions: NOTHING }],
  security: [],
  tags: [],
  paths: [],
  webhooks: NOTHING,
  informationExtensions: NOTHING,
  componentsExtensions: NOTHING,
  pathsExtensions: NOTHING,
  extensions: NOTHING,
};

function root(definitions: Partial<Definitions>, api: Partial<RootApi> = {}): Root {
  return {
    entry: { entry: 'api', api: { ...API, ...api } },
    definitions: { ...NO_DEFINITIONS, ...definitions },
    resources: [],
    record: { written: [], places: [], closed: [], unsaid: [] },
  };
}

function edge<K extends Kind>(kind: K, name: string): EdgeTo<K> {
  return { kind, target: { state: 'resolved', to: at(named(name)) } };
}

function use<K extends Kind>(kind: K, name: string): UseOf<K> {
  return { edge: edge(kind, name) };
}

function uses<K extends Kind>(kind: K, name: string): ReadonlyMap<string, UseOf<K>> {
  return new Map([['a', use(kind, name)]]);
}

function one<K extends Kind>(is: Defined<K>['is'], id: DefinitionId = at(named('held'))) {
  return [{ id, aliases: [], is }];
}

function byShape(shape: Shape): RootCarried {
  return { by: 'shape', shape, styled: { style: 'simple', explode: false, reserved: false } };
}

/** What `danglingEdges` says of one target, as a kind and the name it was given here. */
function found(value: Root): readonly (readonly [Kind, string])[] {
  return danglingEdges(value).map(({ kind, to }) => {
    const [step] = to.place;
    return [kind, step?.step === 'named' ? step.name : 'the document'];
  });
}

const JSON_CONTENT: RootContent = {
  range: range('application', 'json'),
  media: use('media', 'content'),
};
const MEDIA: RootMedia = { examples: NOTHING, extensions: NOTHING };
const CARRIER: RootHeader = {
  required: false,
  deprecated: false,
  carried: byShape(STRING),
  examples: NOTHING,
  extensions: NOTHING,
};
const BY_MEDIA: RootHeader = {
  ...CARRIER,
  carried: { by: 'media', range: range('text', 'plain'), media: use('media', 'carrying') },
  examples: uses('example', 'shown'),
};
const OPERATION: RootOperation = {
  tags: [],
  parameters: [],
  responses: [],
  callbacks: NOTHING,
  responsesExtensions: NOTHING,
  deprecated: false,
  extensions: NOTHING,
};

const ITEM: Defined<'path-item'>['is'] = { parameters: [], operations: [], extensions: NOTHING };

describe('a document with one named schema', () => {
  const SUBJECT = at(named('Subject'));
  const media = one<'media'>({ ...MEDIA, whole: ref(SUBJECT) }, at(named('content')));
  const response = one<'response'>({
    description: 'Found',
    headers: NOTHING,
    content: [JSON_CONTENT],
    follows: NOTHING,
    extensions: NOTHING,
  });

  it('has no dangling edge when the one root holds the schema beside the parts', () => {
    const whole = root({ media, response, shape: one<'shape'>(STRING, SUBJECT) });

    expect(danglingEdges(whole)).toEqual([]);
    expect(definitionAt(whole, 'shape', at(named('Subject')))?.is).toEqual(STRING);
  });

  it('has one where the schema is not held', () => {
    expect(danglingEdges(root({ media, response }))).toEqual([{ kind: 'shape', to: SUBJECT }]);
  });

  it('has one where only a thing of another kind is held at that place', () => {
    const example = one<'example'>(
      { value: { given: 'serialised', text: 'maths' }, extensions: NOTHING },
      SUBJECT,
    );

    expect(danglingEdges(root({ media, response, example }))).toEqual([
      { kind: 'shape', to: SUBJECT },
    ]);
  });
});

describe('an edge of a part that reaches nothing is found', () => {
  it('in what is said of a path', () => {
    const item = one<'path-item'>({
      parameters: [use('parameter', 'shared')],
      operations: [{ method: method('get'), operation: use('operation', 'get') }],
      extensions: NOTHING,
    });

    expect(found(root({ 'path-item': item }))).toEqual([
      ['parameter', 'shared'],
      ['operation', 'get'],
    ]);
  });

  it('in an operation', () => {
    const operation = one<'operation'>({
      ...OPERATION,
      tags: [edge('tag', 'tag')],
      parameters: [use('parameter', 'own')],
      body: use('body', 'sent'),
      responses: [{ on: on(200), response: use('response', 'ok') }],
      callbacks: uses('callback', 'later'),
      security: [[{ scheme: edge('scheme', 'key'), asks: [] }]],
    });

    expect([...found(root({ operation }))].sort()).toEqual([
      ['body', 'sent'],
      ['callback', 'later'],
      ['parameter', 'own'],
      ['response', 'ok'],
      ['scheme', 'key'],
      ['tag', 'tag'],
    ]);
  });

  it('in a parameter and in a header, carried by a media type or by a shape', () => {
    const named_ = { name: 'q', location: 'query', mayBeEmpty: false } as const;
    const carried = byShape(ref(at(named('S'))));
    const byMedia = [
      ['media', 'carrying'],
      ['example', 'shown'],
    ];

    expect(found(root({ parameter: one<'parameter'>({ ...BY_MEDIA, ...named_ }) }))).toEqual(
      byMedia,
    );
    expect(found(root({ header: one<'header'>(BY_MEDIA) }))).toEqual(byMedia);
    expect(
      found(root({ parameter: one<'parameter'>({ ...CARRIER, ...named_, carried }) })),
    ).toEqual([['shape', 'S']]);
    expect(found(root({ header: one<'header'>({ ...CARRIER, carried }) }))).toEqual([
      ['shape', 'S'],
    ]);
  });

  it('in a body and in a response', () => {
    const body = one<'body'>({ required: true, content: [JSON_CONTENT], extensions: NOTHING });
    const response = one<'response'>({
      headers: uses('header', 'trace'),
      content: [JSON_CONTENT],
      follows: uses('follow', 'next'),
      extensions: NOTHING,
    });

    expect(found(root({ body }))).toEqual([['media', 'content']]);
    expect(found(root({ response }))).toEqual([
      ['header', 'trace'],
      ['media', 'content'],
      ['follow', 'next'],
    ]);
  });

  it('in a media type: its shapes, its examples and its encodings, one within another', () => {
    const encoding = (name: string) => ({
      headers: uses('header', name),
      extensions: NOTHING,
    });
    const media = one<'media'>({
      ...MEDIA,
      whole: ref(at(named('whole'))),
      each: ref(at(named('each'))),
      examples: uses('example', 'shown'),
      encodings: {
        by: 'name',
        names: new Map([
          [
            'file',
            {
              ...encoding('outer'),
              within: { by: 'position', positions: [encoding('first')], after: encoding('after') },
            },
          ],
        ]),
      },
    });

    expect([...found(root({ media }))].sort()).toEqual([
      ['example', 'shown'],
      ['header', 'after'],
      ['header', 'first'],
      ['header', 'outer'],
      ['shape', 'each'],
      ['shape', 'whole'],
    ]);
  });

  it('in a link, a callback and a tag', () => {
    const follow = one<'follow'>({
      operation: edge('operation', 'next'),
      parameters: [],
      extensions: NOTHING,
    });
    const callback = one<'callback'>({
      calls: [{ to: ['/'], item: use('path-item', 'called') }],
      extensions: NOTHING,
    });
    // A tag may say it is of a kind, in any words: these are the words of a shape.
    const tag = one<'tag'>({
      name: 'a',
      kind: 'reference',
      parent: edge('tag', 'above'),
      extensions: NOTHING,
    });

    expect(found(root({ follow }))).toEqual([['operation', 'next']]);
    expect(found(root({ callback }))).toEqual([['path-item', 'called']]);
    expect(found(root({ tag }))).toEqual([['tag', 'above']]);
  });

  it('in what is said of the API as a whole', () => {
    const value = root(
      {},
      {
        security: [[{ scheme: edge('scheme', 'key'), asks: [] }]],
        tags: [use('tag', 'shown')],
        paths: [{ path: address('/a'), item: use('path-item', 'at') }],
        webhooks: uses('path-item', 'sent'),
      },
    );

    expect([...found(value)].sort()).toEqual([
      ['path-item', 'at'],
      ['path-item', 'sent'],
      ['scheme', 'key'],
      ['tag', 'shown'],
    ]);
  });

  it('and one that does not say its kind is an error, never passed over', () => {
    // What a place for an edge added later, and not narrowed here, would be.
    const plain: Edge = { target: { state: 'resolved', to: at(named('lost')) } };
    const added = { ...MEDIA, added: plain };

    expect(() => danglingEdges(root({ media: one<'media'>(added) }))).toThrow(
      'does not say what kind',
    );
  });
});

describe('an edge of a shape that reaches nothing is found', () => {
  const LOST = at(named('lost'));
  const lost = ref(LOST);
  const pattern = { dialect: 'ecma-262', source: 'a', flags: [] } as const;
  const NESTED: Readonly<Record<string, Shape>> = {
    reference: lost,
    'reference-in-scope': {
      kind: 'reference-in-scope',
      anchor: 'node',
      edge: { target: { state: 'resolved', to: LOST } },
    },
    field: object({ fields: fields({ a: lost }) }),
    'keys by pattern': object({ patterns: [{ pattern, shape: lost }] }),
    'keys by shape': object({ patterns: [{ keys: lost, shape: EVERY }] }),
    names: object({ names: lost }),
    'other keys': object({ rest: lost }),
    position: { kind: 'by-kind', kinds: { array: { positions: [lost], after: 'unstated' } } },
    after: { kind: 'by-kind', kinds: { array: { after: lost } } },
    contains: {
      kind: 'by-kind',
      kinds: { array: { after: 'unstated', contains: { shape: lost, least: 1n } } },
    },
    all: { kind: 'all', of: [EVERY, lost] },
    some: { kind: 'some', of: [lost] },
    one: { kind: 'one', of: [lost] },
    first: { kind: 'first', of: [lost] },
    not: { kind: 'not', of: lost },
    test: { kind: 'when', test: lost },
    then: { kind: 'when', test: EVERY, then: lost },
    otherwise: { kind: 'when', test: EVERY, otherwise: lost },
    'rest-of over': { kind: 'rest-of', over: lost },
    'rest-of keys': { kind: 'rest-of', over: EVERY, keys: lost },
    'rest-of items': { kind: 'rest-of', over: EVERY, items: lost },
    'absent-becomes': {
      kind: 'absent-becomes',
      of: lost,
      value: { kind: 'null' },
      checked: true,
    },
    said: { kind: 'said', said: { title: 'A' }, of: lost },
  };

  it.each(Object.entries(NESTED))('%s', (_, shape) => {
    expect(danglingEdges(root({ shape: one<'shape'>(shape) }))).toEqual([
      { kind: 'shape', to: LOST },
    ]);
  });

  it('even where it says it is to a part, and the part is held', () => {
    const wrong: Shape = { kind: 'reference', edge: edge('scheme', 'lost') };
    const scheme = one<'scheme'>(
      { deprecated: false, by: { scheme: 'mutual-tls' }, extensions: NOTHING },
      LOST,
    );

    expect(danglingEdges(root({ shape: one<'shape'>(wrong), scheme }))).toEqual([
      { kind: 'shape', to: LOST },
    ]);
  });

  it('and so is an entry that is not held', () => {
    const value: Root = { ...root({}), entry: { entry: 'shape', at: at() } };

    expect(danglingEdges(value)).toEqual([{ kind: 'shape', to: at() }]);
  });

  it('in a fact the model may come to have: beside an edge, inside one, and in a set', () => {
    const more = {
      kind: 'reference',
      edge: {
        target: { state: 'undeclared', called: { by: 'reference', reference: 'a' } },
        also: edge('tag', 'inside'),
      },
      beside: new Set([edge('tag', 'beside')]),
    } as const;

    expect(found(root({ shape: one<'shape'>(more) }))).toEqual([
      ['tag', 'inside'],
      ['tag', 'beside'],
    ]);
  });

  it('but an edge that says it is undeclared or ambiguous is not dangling', () => {
    const undeclared: Shape = {
      kind: 'reference',
      edge: { target: { state: 'undeclared', called: { by: 'reference', reference: 'a' } } },
    };
    const ambiguous: Shape = {
      kind: 'reference',
      edge: { target: { state: 'ambiguous', candidates: [LOST] } },
    };
    const shape = one<'shape'>({ kind: 'all', of: [undeclared, ambiguous] });

    expect(danglingEdges(root({ shape }))).toEqual([]);
  });
});

describe('a document that does not hold together says each way it does not', () => {
  const A = at(named('A'));
  const whole: Root = {
    ...root(
      { shape: one<'shape'>(STRING, A), 'path-item': one<'path-item'>(ITEM, at(named('item'))) },
      {
        paths: [
          {
            path: address('/a/', { variable: 'b' }),
            item: use('path-item', 'item'),
          },
        ],
      },
    ),
    resources: [{ id: DOCUMENT, dynamicAnchors: new Map([['node', A]]) }],
  };
  const withShapes = (...shape: Definitions['shape']): Root => ({
    ...whole,
    definitions: { ...whole.definitions, shape },
  });
  const [held] = whole.definitions.shape;

  it('and one that does has no fault', () => {
    expect(faultsIn(whole)).toEqual([]);
  });

  it('an edge that reaches nothing', () => {
    const lost = ref(at(named('lost')));

    expect(faultsIn(withShapes(...one<'shape'>(lost, A)))).toEqual([
      { fault: 'dangling', kind: 'shape', to: at(named('lost')) },
    ]);
  });

  it('two definitions of one kind at one place, however alike, said once', () => {
    const [other] = one<'shape'>(NUMBER, at(named('A')));

    expect(held).toBeDefined();
    expect(other).toBeDefined();
    const shapes = [held, other, held].flatMap((shape) => (shape === undefined ? [] : [shape]));
    expect(faultsIn(withShapes(...shapes))).toEqual([
      { fault: 'defined twice', kind: 'shape', id: A },
    ]);
  });

  it('but not two of different kinds at one place', () => {
    const tag = one<'tag'>({ name: 'A', extensions: NOTHING }, A);

    expect(faultsIn({ ...whole, definitions: { ...whole.definitions, tag } })).toEqual([]);
  });

  it('a dynamic anchor at a shape that is not held', () => {
    const to = at(named('lost'));
    const resources = [{ id: DOCUMENT, dynamicAnchors: new Map([['node', to]]) }];

    expect(faultsIn({ ...whole, resources })).toEqual([
      { fault: 'anchor of nothing', resource: DOCUMENT, anchor: 'node', to },
    ]);
  });

  it('a resource that a definition is in and the document does not hold, said once', () => {
    const shapes = ['a', 'b'].flatMap((name) =>
      one<'shape'>(STRING, inResource('elsewhere', named(name))),
    );

    expect(faultsIn(withShapes(...one<'shape'>(STRING, A), ...shapes))).toEqual([
      { fault: 'resource not held', resource: identified('elsewhere') },
    ]);
  });

  it.each([
    ['text in two parts', address('/a', '/b')],
    ['a part of no text', address('/a', '')],
    ['a variable with no name', address('/a/', { variable: '' })],
    ['a variable written as text', address('/a/{b}')],
    ['a variable whose name closes it', address('/a/', { variable: 'b}' })],
  ])('a path that no text reads as, for it has %s', (_name, path) => {
    const api = {
      ...API,
      paths: [{ path, item: use('path-item', 'item') }],
    };

    expect(faultsIn({ ...whole, entry: { entry: 'api', api } })).toEqual([
      { fault: 'no path', path },
    ]);
  });
});

describe('a key that must be present, said beside a field of that key', () => {
  const twice = object({ fields: fields({ a: STRING, b: STRING }), required: new Set(['a', 'c']) });
  const fault = { fault: 'required beside its field', key: 'a' };
  const resources = [{ id: DOCUMENT, dynamicAnchors: NOTHING }];

  it.each<[string, Kind, Partial<Definitions>]>([
    ['a schema', 'shape', { shape: one<'shape'>(twice) }],
    ['a schema inside another', 'shape', { shape: one<'shape'>({ kind: 'not', of: twice }) }],
    [
      'a parameter or a header',
      'header',
      { header: one<'header'>({ ...CARRIER, carried: byShape(twice) }) },
    ],
    ['a media type', 'media', { media: one<'media'>({ ...MEDIA, each: twice }) }],
  ])('is a fault in %s', (_name, kind, definitions) => {
    expect(faultsIn({ ...root(definitions), resources })).toEqual([
      { ...fault, kind, id: at(named('held')) },
    ]);
  });

  it('is none where the key has no field', () => {
    const shape = one<'shape'>(object({ fields: fields({ a: STRING }), required: new Set(['c']) }));

    expect(faultsIn({ ...root({ shape }), resources })).toEqual([]);
  });
});

describe('a count below none', () => {
  const shut = { rest: NONE };
  const resources = [{ id: DOCUMENT, dynamicAnchors: NOTHING }];

  it.each<[string, Shape]>([
    ['characters', { kind: 'by-kind', kinds: { string: { length: { least: -5n } } } }],
    ['items', array({ length: { most: -5n } })],
    ['items that match', array({ contains: { shape: STRING, least: -5n } })],
    ['items that match, at most', array({ contains: { shape: STRING, least: 0n, most: -5n } })],
    ['keys', object({ ...shut, count: { least: -5n } })],
    ['items inside another', { kind: 'not', of: array({ length: { least: -5n } }) }],
  ])('is a fault: of %s', (_name, stated) => {
    expect(faultsIn({ ...root({ shape: one<'shape'>(stated) }), resources })).toEqual([
      { fault: 'count below none', kind: 'shape', id: at(named('held')), count: -5n },
    ]);
  });

  it('is none where nothing is below 0', () => {
    const stated = array({
      length: { least: 0n, most: 3n },
      contains: { shape: STRING, least: 0n },
    });

    expect(faultsIn({ ...root({ shape: one<'shape'>(stated) }), resources })).toEqual([]);
  });
});

describe('a method the formats name, held as another token', () => {
  const resources = [{ id: DOCUMENT, dynamicAnchors: NOTHING }];
  const faultsOf = (token: string): ReturnType<typeof faultsIn> => {
    const operations = [
      { method: { method: 'other', token } as const, operation: use('operation', 'held') },
    ];
    const operation = one<'operation'>(OPERATION);
    const item = one<'path-item'>({ ...ITEM, operations });
    return faultsIn({ ...root({ operation, 'path-item': item }), resources });
  };

  it.each(['get', 'GET', 'query'])('is a fault: %s', (token) => {
    expect(faultsOf(token)).toEqual([
      { fault: 'method by another name', id: at(named('held')), token },
    ]);
  });

  it('is none where no format names it', () => {
    expect(faultsOf('PURGE')).toEqual([]);
  });
});

type Said = Extract<Shape, { readonly kind: 'said' }>['said'];

describe('what is said under a name that has a place of its own', () => {
  const resources = [{ id: DOCUMENT, dynamicAnchors: NOTHING }];
  const faultsOf = (said: Said, of: Bare): ReturnType<typeof faultsIn> => {
    const shape = one<'shape'>({ kind: 'not', of: { kind: 'said', said, of } });
    return faultsIn({ ...root({ shape }), resources });
  };
  const written = (token: string): Said => ({
    content: { written: { encoding: 'other', token } },
  });

  it('is a fault of a content encoding the RFCs name', () => {
    expect(faultsOf(written('base64'), STRING)).toEqual([
      { fault: 'encoding by another name', kind: 'shape', id: at(named('held')), token: 'base64' },
    ]);
    expect(faultsOf(written('x-uuencode'), STRING)).toEqual([]);
  });

  it.each<[string, Bare]>([
    ['date', STRING],
    ['date', EVERY],
    ['date', { kind: 'absent-becomes', value: { kind: 'null' }, checked: true, of: STRING }],
  ])(
    'is a fault of a format JSON Schema defines, of a shape that takes strings: %s',
    (name, of) => {
      expect(faultsOf({ format: name }, of)).toEqual([
        { fault: 'format only said', kind: 'shape', id: at(named('held')), name },
      ]);
    },
  );

  it.each<[string, Bare]>([
    ['uri', NUMBER],
    ['int32', NUMBER],
    ['int32', STRING],
    ['int64', EVERY],
    ['char', STRING],
    ['password', STRING],
    ['cuid', STRING],
    ['date', ref(at(named('held')))],
  ])('is none where the name decides nothing of it: %s', (name, of) => {
    expect(faultsOf({ format: name }, of)).toEqual([]);
  });
});

describe('the versions the record says its documents are in', () => {
  const is = { major: 3n, minor: 1n, patch: 0n };
  const later = { major: 3n, minor: 2n, patch: 0n };
  const other: ResourceId = identified('other');
  const saying = (...versions: NonNullable<Root['record']['versions']>): Root => ({
    ...root({}),
    resources: [DOCUMENT, other].map((id) => ({ id, dynamicAnchors: NOTHING })),
    record: { ...root({}).record, versions },
  });

  it('are one for each document, which may differ', () => {
    expect(faultsIn(saying({ of: DOCUMENT, is }, { of: other, is: later }))).toEqual([]);
  });

  it('are at fault where one document has two, or one is of no document held', () => {
    const lost: ResourceId = identified('lost');

    expect(faultsIn(saying({ of: other, is }, { of: other, is: later }))).toEqual([
      { fault: 'two versions', resource: other },
    ]);
    expect(faultsIn(saying({ of: lost, is }))).toEqual([
      { fault: 'resource not held', resource: lost },
    ]);
  });
});

describe('a keyword JSON Schema defines, held among those no format does', () => {
  const resources = [{ id: DOCUMENT, dynamicAnchors: NOTHING }];
  const faultsOf = (name: string): ReturnType<typeof faultsIn> => {
    const extensions = new Map([[name, { kind: 'null' } as const]]);
    const shape = one<'shape'>({
      kind: 'not',
      of: { kind: 'said', said: { extensions }, of: NUMBER },
    });
    return faultsIn({ ...root({ shape }), resources });
  };

  // As `z.number().meta({ minimum: 5 })` gives, which takes 1: written, it would decide.
  it.each(['minimum', 'title', '$ref', 'unevaluatedProperties'])('is a fault: %s', (name) => {
    expect(faultsOf(name)).toEqual([
      { fault: 'keyword only said', kind: 'shape', id: at(named('held')), name },
    ]);
  });

  it.each(['x-minimum', 'dependencies', 'nullable', 'constructor'])('is none: %s', (name) => {
    expect(faultsOf(name)).toEqual([]);
  });
});

describe('a server whose address no text reads as', () => {
  const other = {
    address: address('https://', 'b'),
    variables: NOTHING,
    extensions: NOTHING,
  };
  const fault = { fault: 'no address', address: other.address };
  const resources = [{ id: DOCUMENT, dynamicAnchors: NOTHING }];

  it.each<[string, Root]>([
    ['the API', root({}, { servers: [other] })],
    ['a path', root({ 'path-item': one<'path-item'>({ ...ITEM, servers: [other] }) })],
    ['an operation', root({ operation: one<'operation'>({ ...OPERATION, servers: [other] }) })],
    [
      'a link',
      root({
        operation: one<'operation'>(OPERATION),
        follow: one<'follow'>({
          operation: edge('operation', 'held'),
          parameters: [],
          server: other,
          extensions: NOTHING,
        }),
      }),
    ],
  ])('is a fault in %s', (_name, value) => {
    expect(faultsIn({ ...value, resources })).toEqual([fault]);
  });
});

/**
 * `Fits` is worked out by the compiler, so `type-check` is what fails if one changes:
 * the test runner does not read types.
 */
type Fits<From, To> = [From] extends [To] ? true : false;

describe('an edge of the wrong target kind does not compile', () => {
  it('among the parameters and the tags of an operation', () => {
    const parameter: Fits<UseOf<'parameter'>, RootOperation['parameters'][number]> = true;
    const response: Fits<UseOf<'response'>, RootOperation['parameters'][number]> = false;
    const plain: Fits<Edge, RootOperation['tags'][number]> = false;
    const schemeAsTag: Fits<EdgeTo<'scheme'>, RootOperation['tags'][number]> = false;

    expect([parameter, response, plain, schemeAsTag]).toEqual([true, false, false, false]);
  });

  it('between any two kinds', () => {
    type Wrong = {
      [From in Kind]: {
        [To in Exclude<Kind, From>]: Fits<EdgeTo<From>, EdgeTo<To>>;
      }[Exclude<Kind, From>];
    }[Kind];
    const anyFits: Wrong = false;
    const noneFits: Fits<Wrong, false> = true;

    expect([anyFits, noneFits]).toEqual([false, true]);
  });
});

it.each<[string, MediaRange, boolean]>([
  ['its parts', range('application', 'json'), false],
  ['a type with a slash', range('application/json', ''), true],
  ['letters of the other case', range('Text', 'plain'), true],
  ['a parameter with no name', { ...range('a', 'b'), parameters: new Map([['', 'c']]) }, true],
])('content is of a media type that some text has: %s', (_what, stated, isFault) => {
  const content = [{ ...JSON_CONTENT, range: stated }];
  const body: Defined<'body'> = {
    id: at(named('sent')),
    aliases: [],
    is: { required: true, content, extensions: NOTHING },
  };
  const header: Defined<'header'> = {
    id: at(named('carried')),
    aliases: [],
    is: { ...BY_MEDIA, carried: { by: 'media', range: stated, media: use('media', 'sent') } },
  };
  const faults = faultsIn(root({ body: [body], header: [header] }));
  const fault = { fault: 'no media type', range: stated };

  expect(faults.filter((one) => one.fault === 'no media type')).toEqual(
    isFault ? [fault, fault] : [],
  );
});
