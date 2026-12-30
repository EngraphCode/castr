/**
 * The canonical rules, for a whole description: a meaning written two ways is one value
 * wherever it stands, and what differs is left apart.
 */

import { describe, expect, it } from 'vitest';

import { DOCUMENT, STRING, at, identified, named, object } from './build.js';
import { NOTHING, address, method, on, range } from './build-boundary.js';
import type { Api } from './boundary.js';
import { canonicalRoot } from './canonical-root.js';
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
import type { Constant, Shape } from './model.js';
import type { Defined, Definitions, Root } from './root.js';

const X = at(named('x'));
const Y = at(named('y'));
const Z = at(named('z'));
const JSON_TYPE = range('application', 'json');
const TEXT_TYPE = range('text', 'plain');

/** One value written two ways: the second is the one form. */
type Ways = readonly [Constant, Constant];
const TEN: Ways = [
  { kind: 'number', value: { coefficient: 10n, exponent: 0n } },
  { kind: 'number', value: { coefficient: 1n, exponent: 1n } },
];
const SHAPES: readonly [Shape, Shape] = [{ kind: 'all', of: [{ kind: 'every' }, STRING] }, STRING];

const own = (value: Constant): ReadonlyMap<string, Constant> => new Map([['x-a', value]]);
const STYLED = { style: 'form', explode: true, reserved: false } as const;

function parameter(example: Constant, shape: Shape): Defined<'parameter'>['is'] {
  return {
    ...PARAMETER,
    name: 'p',
    location: 'query',
    required: false,
    carried: { by: 'shape', shape, styled: STYLED },
    example,
    extensions: own(example),
  };
}

/** A value and a shape in each place of a description that holds one. */
function everywhere(ten: Constant, shape: Shape): Root {
  const extensions = own(ten);
  const encoding = { headers: NOTHING, extensions };
  const more = { url: 'u', extensions };
  const server: Api['servers'][number] = {
    address: address('/', { variable: 'v' }),
    variables: new Map([['v', { default: 'a', extensions }]]),
    extensions,
  };
  const flow = { scopes: NOTHING, extensions };
  return describing(
    {
      extensions,
      informationExtensions: extensions,
      componentsExtensions: extensions,
      pathsExtensions: extensions,
      contact: { extensions },
      licence: { name: 'n', held: { as: 'unsaid' }, extensions },
      more,
      servers: [server],
    },
    {
      shape: [one<'shape'>(X, shape)],
      'path-item': [one<'path-item'>(X, { ...ITEM, servers: [server], extensions })],
      operation: [
        one<'operation'>(X, {
          ...OPERATION,
          servers: [server],
          more,
          responsesExtensions: extensions,
          extensions,
        }),
      ],
      parameter: [one<'parameter'>(X, parameter(ten, shape))],
      header: [
        one<'header'>(X, {
          required: false,
          deprecated: false,
          carried: { by: 'shape', shape, styled: { ...STYLED, style: 'simple' } },
          example: ten,
          examples: NOTHING,
          extensions,
        }),
      ],
      body: [one<'body'>(X, { required: true, content: [], extensions })],
      media: [
        one<'media'>(X, {
          whole: shape,
          each: shape,
          example: ten,
          examples: NOTHING,
          encodings: {
            by: 'position',
            positions: [{ ...encoding, within: { by: 'name', names: new Map([['f', encoding]]) } }],
            after: encoding,
          },
          extensions,
        }),
      ],
      response: [one<'response'>(X, { ...OK, extensions })],
      example: (['data', 'data and serialised', 'data and elsewhere', 'unsaid'] as const).map(
        (given, index) =>
          one<'example'>(at(named('e'), { step: 'position', index }), {
            value: {
              data: { given: 'data', data: ten } as const,
              'data and serialised': {
                given: 'data and serialised',
                data: ten,
                text: 't',
              } as const,
              'data and elsewhere': { given: 'data and elsewhere', data: ten, url: 'u' } as const,
              unsaid: { given: 'unsaid', value: ten } as const,
            }[given],
            extensions,
          }),
      ),
      follow: [
        one<'follow'>(X, {
          operation: edge('operation', X),
          parameters: [{ name: 'p', value: { passed: 'constant', value: ten } }],
          body: { passed: 'constant', value: ten },
          server,
          extensions,
        }),
      ],
      callback: [one<'callback'>(X, { calls: [], extensions })],
      scheme: [
        one<'scheme'>(X, {
          deprecated: false,
          by: {
            scheme: 'oauth2',
            flowsExtensions: extensions,
            implicit: { ...flow, authorise: 'a' },
            password: { ...flow, token: 't' },
            clientCredentials: { ...flow, token: 't' },
            authorisationCode: { ...flow, authorise: 'a', token: 't' },
            deviceAuthorisation: { ...flow, device: 'd', token: 't' },
          },
          extensions,
        }),
      ],
      tag: [one<'tag'>(X, { name: 't', more, extensions })],
    },
  );
}

describe('a description', () => {
  it('has each value and each shape in its one form, wherever it stands', () => {
    const written = everywhere(TEN[0], SHAPES[0]);
    const formed = everywhere(TEN[1], SHAPES[1]);

    expect(written).not.toEqual(formed);
    expect(canonicalRoot(written)).toEqual(canonicalRoot(formed));
    expect(canonicalRoot(formed)).toEqual(formed);
  });

  it('and so do the other documents it is made of', () => {
    const made = (value: Constant): Root => {
      const root = describing({}, {});
      const says = describing({ extensions: own(value) }, {}).entry;
      const others = [
        { is: identified('b'), ...(says.entry === 'api' ? { says: says.api } : {}) },
      ] as const;
      return { ...root, documents: { made: 'of several', entry: { is: identified('a') }, others } };
    };

    expect(canonicalRoot(made(TEN[0]))).toEqual(made(TEN[1]));
  });

  it('changes nothing that is in its one form already', () => {
    const once = canonicalRoot(everywhere(TEN[0], SHAPES[0]));

    expect(canonicalRoot(once)).toEqual(once);
  });

  it('leaves two that differ apart', () => {
    const eleven: Constant = { kind: 'number', value: { coefficient: 11n, exponent: 0n } };

    expect(canonicalRoot(everywhere(eleven, STRING))).not.toEqual(
      canonicalRoot(everywhere(TEN[1], STRING)),
    );
    expect(canonicalRoot(everywhere(TEN[1], object({})))).not.toEqual(
      canonicalRoot(everywhere(TEN[1], STRING)),
    );
  });
});

describe('what OpenAPI keys by a name, and so gives no order', () => {
  const first = { range: JSON_TYPE, media: use('media', Y) };
  const content = [first, { ...first, range: TEXT_TYPE }];
  const responses = [on(200), on(404)].map((status) => ({
    on: status,
    response: use('response', X),
  }));
  const operations = (['get', 'put'] as const).map((name) => ({
    method: method(name),
    operation: use('operation', X),
  }));
  const requirement = [X, Y].map((id) => ({ scheme: edge('scheme', id), asks: ['a', 'b'] }));
  const scheme = [X, Y].map((id) =>
    one<'scheme'>(id, {
      deprecated: false,
      by: { scheme: 'mutual-tls' },
      extensions: NOTHING,
    }),
  );
  const FILED = ['a', 'b'].map((name) => ({ kind: 'component' as const, name, in: DOCUMENT }));
  const turned = <T>(list: readonly T[]): readonly T[] => [...list].reverse();
  const api = (turn: typeof turned): Root =>
    describing({ paths: turn([path('/a', X), path('/b', X)]) }, {});
  const part = (definitions: Partial<Definitions>): Root => describing({}, definitions);

  it.each<[string, (turn: typeof turned) => Root]>([
    ['paths', api],
    ['definitions', (turn) => part({ scheme: turn(scheme) })],
    [
      'the content of a body',
      (turn) =>
        part({ body: [one(X, { required: true, content: turn(content), extensions: NOTHING })] }),
    ],
    [
      'the content of a response',
      (turn) => part({ response: [one(X, { ...OK, content: turn(content) })] }),
    ],
    [
      'responses',
      (turn) => part({ operation: [one(X, { ...OPERATION, responses: turn(responses) })] }),
    ],
    [
      'the operations of a path',
      (turn) => part({ 'path-item': [one(X, { ...ITEM, operations: turn(operations) })] }),
    ],
    [
      'the schemes of a requirement, and what each asks',
      (turn) =>
        part({
          operation: [
            one(X, {
              ...OPERATION,
              security: [turn(requirement.map((each) => ({ ...each, asks: turn(each.asks) })))],
            }),
          ],
        }),
    ],
    ['other names', (turn) => part({ shape: [one<'shape'>(X, STRING, ...turn(FILED))] })],
    [
      'other names of a use',
      (turn) =>
        part({
          header: [
            {
              id: X,
              aliases: turn(FILED),
              uses: { ...use('header', Y), instead: { description: 'd' } },
            },
          ],
        }),
    ],
  ])('is one value in either order: %s', (_name, made) => {
    const [stated, other] = [made((list) => list), made(turned)];

    expect(stated).not.toEqual(other);
    expect(canonicalRoot(stated)).toEqual(canonicalRoot(other));
  });

  it('is told apart from what has one: parameters, servers and the tags of an API', () => {
    const parameters = [use('parameter', X), use('parameter', Y)];
    const tags = [use('tag', X), use('tag', Z)];
    const item = (given: typeof parameters): Root =>
      part({ 'path-item': [one(X, { ...ITEM, parameters: given })] });

    expect(canonicalRoot(item(parameters))).not.toEqual(
      canonicalRoot(item([...turned(parameters)])),
    );
    expect(canonicalRoot(describing({ tags }, {}))).not.toEqual(
      canonicalRoot(describing({ tags: turned(tags) }, {})),
    );
  });
});

it('a document that is entered at a shape keeps its entry and its record', () => {
  const root: Root = {
    ...describing({}, { shape: [one<'shape'>(X, SHAPES[0])] }),
    entry: { entry: 'shape', at: X },
  };

  expect(canonicalRoot(root)).toEqual({
    ...root,
    definitions: { ...root.definitions, shape: [one<'shape'>(X, SHAPES[1])] },
  });
});
