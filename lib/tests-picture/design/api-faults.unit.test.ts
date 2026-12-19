/**
 * What an API says twice, and what it says as if no format defined it: each is written by hand
 * here, and is found.
 */

import { describe, expect, it } from 'vitest';

import { loadDefinition } from '../rows/definitions.js';
import type { Inventory } from '../rows/inventory.js';
import {
  openApi31Objects,
  openApi32Objects,
  openApi32SchemaVocabulary,
} from '../rows/published-rows.js';

import { STRING, at, named } from './build.js';
import type { Api, Media } from './boundary.js';
import { NOTHING, address, range } from './build-boundary.js';
import {
  ITEM,
  OK,
  OPERATION,
  PARAMETER,
  describing,
  edge,
  one,
  path,
  use,
} from './fragments/build.js';
import type { Constant, DefinitionId } from './model.js';
import { faultsIn } from './root.js';
import type { Defined, Definitions } from './root.js';
import { FIELDS, isFieldOf } from './slice/grammar/field-name.js';
import type { FieldsOf } from './slice/grammar/field-name.js';

const X = at(named('x'));
const Y = at(named('y'));
const JSON_TYPE = range('application', 'json');
const ONE: Constant = { kind: 'string', value: 'b' };

function faultsOf(definitions: Partial<Definitions>, api: Partial<Api> = {}): unknown {
  return faultsIn(describing(api, definitions));
}

function added(name: string): ReadonlyMap<string, Constant> {
  return new Map([
    [name, ONE],
    ['x-own', ONE],
  ]);
}

describe('a path', () => {
  const item = [one<'path-item'>(X, ITEM), one<'path-item'>(Y, ITEM)];

  it('is there once, by its parts', () => {
    const twice = address('/a/', { variable: 'b' });
    const paths = [path('/a/{b}', X, twice), path('/c', X), path('/a/{b}', Y, twice)];

    expect(faultsOf({ 'path-item': item }, { paths })).toEqual([
      { fault: 'one path twice', path: twice },
    ]);
  });

  it('may have the item of another', () => {
    expect(faultsOf({ 'path-item': item }, { paths: [path('/a', X), path('/A', X)] })).toEqual([]);
  });
});

describe('a header', () => {
  const header = [
    one<'header'>(Y, {
      required: false,
      deprecated: false,
      examples: PARAMETER.examples,
      extensions: NOTHING,
      carried: {
        by: 'shape',
        shape: STRING,
        styled: { style: 'simple', explode: false, reserved: false },
      },
    }),
  ];
  const BOTH = new Map(['X-A', 'x-b', 'x-a'].map((name) => [name, use('header', Y)]));
  const APART = new Map(['X-A', 'x-b'].map((name) => [name, use('header', Y)]));

  it('is there once in a response, whatever its case', () => {
    const response = (headers: Defined<'response'>['is']['headers']) => [
      one<'response'>(X, { ...OK, headers }),
    ];

    expect(faultsOf({ header, response: response(BOTH) })).toEqual([
      {
        fault: 'one header twice',
        kind: 'response',
        id: X,
        steps: [{ step: 'header', name: 'x-a' }],
      },
    ]);
    expect(faultsOf({ header, response: response(APART) })).toEqual([]);
  });

  it('and once in an encoding, at any depth', () => {
    const encoding = { headers: NOTHING, extensions: NOTHING };
    const within = { by: 'position', positions: [{ ...encoding, headers: BOTH }] } as const;
    const media: Media = {
      encodings: { by: 'name', names: new Map([['f', { ...encoding, within }]]) },
      examples: NOTHING,
      extensions: NOTHING,
    };
    const steps = [
      { step: 'encoding' },
      { step: 'field', name: 'f' },
      { step: 'encoding' },
      { step: 'position', index: 0 },
      { step: 'header', name: 'x-a' },
    ];

    expect(faultsOf({ header, media: [one<'media'>(X, media)] })).toEqual([
      { fault: 'one header twice', kind: 'media', id: X, steps },
    ]);
  });
});

describe('a scheme', () => {
  const scheme = [X, Y].map((id) =>
    one<'scheme'>(id, {
      deprecated: false,
      by: { scheme: 'http', name: 'bearer' },
      extensions: NOTHING,
    }),
  );
  const asking = (id: DefinitionId, ...asks: readonly string[]) => ({
    scheme: edge('scheme', id),
    asks,
  });

  it('is there once in a requirement, whatever it asks', () => {
    const security = [[asking(X, 'a'), asking(Y), asking(X, 'b')]];
    const found = { fault: 'one scheme twice', scheme: edge('scheme', X).target };

    expect(faultsOf({ scheme }, { security })).toEqual([{ ...found, in: { of: 'api' } }]);
    expect(
      faultsOf({ scheme, operation: [one<'operation'>(Y, { ...OPERATION, security })] }),
    ).toEqual([{ ...found, in: { of: 'operation', id: Y } }]);
  });

  it('may be in each of two', () => {
    const security = [[asking(X), asking(Y)], [asking(X)]];

    expect(faultsOf({ scheme }, { security })).toEqual([]);
  });
});

describe('a field that its object defines', () => {
  const found = (object: string, name: string, of: string, id?: DefinitionId): object => ({
    fault: 'field only added',
    object,
    name,
    in: id === undefined ? { of } : { of, id },
  });

  it.each<[string, string, Partial<Api>]>([
    ['openapi', 'info', { extensions: added('info') }],
    ['info', 'title', { informationExtensions: added('title') }],
    ['components', 'schemas', { componentsExtensions: added('schemas') }],
    ['paths', '/a', { pathsExtensions: added('/a') }],
    ['contact', 'email', { contact: { extensions: added('email') } }],
    [
      'license',
      'url',
      { licence: { name: 'n', held: { as: 'unsaid' }, extensions: added('url') } },
    ],
    ['external-documentation', 'url', { more: { url: 'u', extensions: added('url') } }],
    [
      'server',
      'url',
      { servers: [{ address: address('/'), variables: NOTHING, extensions: added('url') }] },
    ],
    [
      'server-variable',
      'enum',
      {
        servers: [
          {
            address: address('/', { variable: 'v' }),
            variables: new Map([['v', { default: 'a', extensions: added('enum') }]]),
            extensions: NOTHING,
          },
        ],
      },
    ],
  ])('is none of those added to an API: %s, %s', (object, name, api) => {
    expect(faultsOf({}, api)).toEqual([found(object, name, 'api')]);
  });

  const content = { range: JSON_TYPE, media: use('media', Y) };

  it.each<[FieldsOf, string, keyof Definitions, Partial<Definitions>]>([
    [
      'operation',
      'operationId',
      'operation',
      { operation: [one(X, { ...OPERATION, extensions: added('operationId') })] },
    ],
    [
      'responses',
      '2XX',
      'operation',
      { operation: [one(X, { ...OPERATION, responsesExtensions: added('2XX') })] },
    ],
    [
      'external-documentation',
      'url',
      'operation',
      { operation: [one(X, { ...OPERATION, more: { url: 'u', extensions: added('url') } })] },
    ],
    [
      'path-item',
      'get',
      'path-item',
      { 'path-item': [one(X, { ...ITEM, extensions: added('get') })] },
    ],
    [
      'parameter',
      'in',
      'parameter',
      {
        parameter: [
          one(X, {
            ...PARAMETER,
            name: 'p',
            location: 'query',
            required: false,
            carried: { by: 'media', ...content },
            extensions: added('in'),
          }),
        ],
        media: [one(Y, { examples: NOTHING, extensions: NOTHING })],
      },
    ],
    [
      'response',
      'links',
      'response',
      { response: [one(X, { ...OK, extensions: added('links') })] },
    ],
    [
      'encoding',
      'contentType',
      'media',
      {
        media: [
          one(X, {
            encodings: {
              by: 'position',
              positions: [],
              after: { headers: NOTHING, extensions: added('contentType') },
            },
            examples: NOTHING,
            extensions: NOTHING,
          }),
        ],
      },
    ],
    ['callbacks', 'a', 'callback', { callback: [one(X, { calls: [], extensions: added('a') })] }],
    [
      'oauth-flow',
      'tokenUrl',
      'scheme',
      {
        scheme: [
          one(X, {
            deprecated: false,
            by: {
              scheme: 'oauth2',
              flowsExtensions: NOTHING,
              password: { token: 't', scopes: NOTHING, extensions: added('tokenUrl') },
            },
            extensions: NOTHING,
          }),
        ],
      },
    ],
    ['tag', 'name', 'tag', { tag: [one(X, { name: 't', extensions: added('name') })] }],
    [
      'xml',
      'wrapped',
      'shape',
      {
        shape: [
          one(X, {
            kind: 'said',
            said: { asXml: { node: { kind: 'text' }, extensions: added('wrapped') } },
            of: STRING,
          }),
        ],
      },
    ],
    [
      'discriminator',
      'mapping',
      'shape',
      {
        shape: [
          one(X, {
            kind: 'said',
            said: {
              discriminator: { key: 'k', mapping: NOTHING, extensions: added('mapping') },
            },
            of: STRING,
          }),
        ],
      },
    ],
  ])('is none of those added to a part: %s, %s', (object, name, of, definitions) => {
    expect(faultsOf(definitions)).toEqual([found(object, name, of, X)]);
  });
});

describe('the fields of each object', () => {
  /** As the published definitions name them, every flow of OAuth 2 as one. */
  function published(inventories: readonly Inventory[]): ReadonlyMap<string, readonly string[]> {
    const fields = new Map<string, Set<string>>();
    for (const { name, fields: own, extensible } of inventories.flatMap(({ objects }) => objects)) {
      if (extensible) {
        const object = name.startsWith('oauth-flows/') ? 'oauth-flow' : name;
        const known = fields.get(object) ?? new Set();
        own.forEach((field) => known.add(field.name));
        fields.set(object, known);
      }
    }
    fields.delete('external-docs');
    return new Map([...fields].map(([name, all]) => [name, [...all].sort()]));
  }

  it('are those OpenAPI 3.1 and 3.2 publish', () => {
    const stated = new Map(Object.entries(FIELDS).map(([name, all]) => [name, [...all].sort()]));

    expect(stated).toEqual(
      published([
        openApi31Objects(loadDefinition),
        openApi32Objects(loadDefinition),
        openApi32SchemaVocabulary(loadDefinition),
      ]),
    );
  });

  it.each<[FieldsOf, string, boolean]>([
    ['responses', '404', true],
    ['responses', 'default', true],
    ['responses', '4xx', false],
    ['paths', 'a', false],
    ['callbacks', 'x-a', false],
    ['tag', 'constructor', false],
  ])('and its keys: %s, %s', (object, name, isOne) => {
    expect(isFieldOf(object, name)).toBe(isOne);
  });
});
