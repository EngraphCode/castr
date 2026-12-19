/**
 * Values of the boundary half that have no meaning: each is written by hand here, and is
 * found, or does not compile.
 */

import { describe, expect, it } from 'vitest';

import { DOCUMENT, NUMBER, STRING, at, named } from './build.js';
import { NOTHING, address, method, on, range } from './build-boundary.js';
import {
  ITEM,
  OK,
  OPERATION,
  PARAMETER,
  describing,
  edge,
  filed,
  one,
  use,
} from './fragments/build.js';
import type { Api, Media } from './boundary.js';
import type { DefinitionId, Step } from './model.js';
import { faultsIn } from './root.js';
import type { Defined, Definitions, Kind, Root } from './root.js';
import type { Passed, Runtime } from './types/runtime.js';

type Parameter = Defined<'parameter'>['is'];
type Follow = Defined<'follow'>['is'];
type Server = Api['servers'][number];
type Styled = Extract<Parameter['carried'], { readonly by: 'shape' }>['styled'];
type Encoding = NonNullable<Extract<Media['encodings'], { readonly by: 'position' }>['after']>;

const X = at(named('x'));
const Y = at(named('y'));
const Z = at(named('z'));
const W = at(named('w'));
const JSON_TYPE = range('application', 'json');
const URL: Runtime = { from: 'url' };

function faultsOf(definitions: Partial<Definitions>, api: Partial<Api> = {}): unknown {
  return faultsIn(describing(api, definitions));
}

/** What is found of one definition, at some steps within it. */
function fault(says: string, kind: Kind, id: DefinitionId, ...steps: readonly Step[]): object {
  return { fault: says, kind, id, steps };
}

function styled(style: Styled['style']): Styled {
  return { style, explode: false, reserved: false };
}

function byStyle(style: Styled['style']): Parameter['carried'] {
  return { by: 'shape', shape: STRING, styled: styled(style) };
}

const BY_MEDIA: Parameter['carried'] = { by: 'media', range: JSON_TYPE, media: use('media', W) };
const QUERY: Parameter = {
  ...PARAMETER,
  name: 'p',
  location: 'query',
  required: false,
  carried: byStyle('form'),
};
const WHOLE: Parameter = { ...QUERY, location: 'whole-query', carried: BY_MEDIA };
const MEDIA: Media = { examples: NOTHING, extensions: NOTHING };
const HELD_MEDIA = [one<'media'>(W, MEDIA)];

describe('the name of an operation', () => {
  it('is that of one, and each other that has it is named', () => {
    const operation = [X, Y].map((id) => one<'operation'>(id, { ...OPERATION, name: 'n' }));

    expect(faultsOf({ operation })).toEqual([
      { fault: 'name of another operation', id: Y, name: 'n' },
    ]);
  });

  it('is not missing from two that have none', () => {
    expect(faultsOf({ operation: [one(X, OPERATION), one(Y, OPERATION)] })).toEqual([]);
  });
});

describe('a parameter', () => {
  it.each<[string, Partial<Parameter>]>([
    ['whole query by style', { location: 'whole-query' }],
    ['not required in a path', { location: 'path', carried: byStyle('simple') }],
    [
      'empty outside the query',
      { location: 'header', carried: byStyle('simple'), mayBeEmpty: true },
    ],
    ['style of another place', { carried: byStyle('matrix') }],
    ['style of another place', { location: 'header', carried: byStyle('form') }],
    ['style of another place', { location: 'cookie', carried: byStyle('deepObject') }],
    [
      'style of another place',
      { location: 'path', required: true, carried: byStyle('spaceDelimited') },
    ],
  ])('%s: %j', (says, more) => {
    const parameter = [one<'parameter'>(X, { ...QUERY, ...more })];

    expect(faultsOf({ parameter })).toEqual([fault(says, 'parameter', X)]);
  });

  it.each<Partial<Parameter>>([
    { mayBeEmpty: true },
    { carried: byStyle('deepObject') },
    { location: 'path', required: true, carried: byStyle('label') },
    { location: 'cookie', carried: byStyle('cookie') },
    { location: 'header', carried: byStyle('simple') },
    { location: 'whole-query', carried: BY_MEDIA },
  ])('that means something has no fault: %j', (more) => {
    const parameter = [one<'parameter'>(X, { ...QUERY, ...more })];

    expect(faultsOf({ parameter, media: HELD_MEDIA })).toEqual([]);
  });

  it('and a header has the one style', () => {
    const { deprecated, examples, extensions } = PARAMETER;
    const is = { deprecated, examples, extensions, required: false, carried: byStyle('form') };

    expect(faultsOf({ header: [one<'header'>(X, is)] })).toEqual([
      fault('style of another place', 'header', X),
    ]);
  });
});

/** The item of a path that gives its one operation, `Z`, these parameters. */
function itemOf(
  parameters: Defined<'path-item'>['is']['parameters'],
): readonly Defined<'path-item'>[] {
  const operations = [{ method: method('get'), operation: use('operation', Z) }];
  return [one<'path-item'>(W, { ...ITEM, parameters, operations })];
}

describe('the whole query as one value', () => {
  const parameter = [one<'parameter'>(X, QUERY), one<'parameter'>(Y, WHOLE)];
  const held = { parameter, media: HELD_MEDIA };
  const [query, whole] = [use('parameter', X), use('parameter', Y)];
  const operationOf = (parameters: Defined<'operation'>['is']['parameters']) => [
    one<'operation'>(Z, { ...OPERATION, parameters }),
  ];
  const FOUND = [fault('query beside the whole query', 'operation', Z)];

  it('is the one parameter of the query of an operation', () => {
    expect(faultsOf({ ...held, operation: operationOf([query, whole]) })).toEqual(FOUND);
    expect(faultsOf({ ...held, operation: operationOf([whole, whole]) })).toEqual([
      ...FOUND,
      fault('one parameter twice', 'operation', Z, {
        step: 'parameter',
        name: 'p',
        location: 'whole-query',
      }),
    ]);
    expect(faultsOf({ ...held, operation: operationOf([whole]) })).toEqual([]);
    expect(faultsOf({ ...held, operation: operationOf([query]) })).toEqual([]);
  });

  it('by way of a use that is filed as a parameter is, and not of one that leads to itself', () => {
    const filed = (edgeTo: string) => ({
      id: at(named('filed')),
      aliases: [],
      uses: { edge: edge('parameter', at(named(edgeTo))), instead: { description: 'd' } },
    });
    const operation = operationOf([query, use('parameter', at(named('filed')))]);
    const leadingTo = (name: string) => ({
      parameter: [...parameter, filed(name)],
      media: HELD_MEDIA,
      operation,
    });

    expect(faultsOf(leadingTo('y'))).toEqual(FOUND);
    expect(faultsOf(leadingTo('filed'))).toEqual([
      { fault: 'use of itself', kind: 'parameter', id: at(named('filed')) },
    ]);
  });

  it('and of its path, whose parameters are the operation’s too', () => {
    const split = { operation: operationOf([query]), 'path-item': itemOf([whole]) };
    const alone = { operation: operationOf([]), 'path-item': itemOf([query, whole]) };

    expect(faultsOf({ ...held, ...split })).toEqual(FOUND);
    expect(faultsOf({ ...held, ...alone })).toEqual([
      fault('query beside the whole query', 'path-item', W),
    ]);
  });

  it('and of the path’s item that its own takes in', () => {
    const taking = one<'path-item'>(X, { ...ITEM, summary: 's', from: edge('path-item', W) });
    const own = one<'path-item'>(Y, {
      ...ITEM,
      parameters: [whole],
      from: edge('path-item', W),
    });
    const operation = operationOf([query]);

    expect(faultsOf({ ...held, operation, 'path-item': [taking, ...itemOf([])] })).toEqual([]);
    expect(faultsOf({ ...held, operation, 'path-item': [own, ...itemOf([])] })).toEqual(FOUND);
  });
});

describe('one parameter in a list more than once', () => {
  const HEADER: Parameter = { ...QUERY, location: 'header', carried: byStyle('simple') };
  const step = (name: string, location: Parameter['location']): Step => ({
    step: 'parameter',
    name,
    location,
  });
  const faultsOfList = (...list: readonly Parameter[]): unknown => {
    const ids = list.map((_, index) => at(named(`p${String(index)}`)));
    const parameter = list.map((is, index) => one<'parameter'>(ids[index] ?? X, is));
    const parameters = ids.map((id) => use('parameter', id));
    return faultsOf({ parameter, operation: [one(Z, { ...OPERATION, parameters })] });
  };

  it('is a fault, said once, whether two parts say it or one is used twice', () => {
    const found = [fault('one parameter twice', 'operation', Z, step('p', 'query'))];
    const parameters = [use('parameter', X), use('parameter', X)];
    const parameter = [one<'parameter'>(X, QUERY)];

    expect(faultsOfList(QUERY, { ...QUERY, required: true }, QUERY)).toEqual(found);
    expect(faultsOf({ parameter, operation: [one(Z, { ...OPERATION, parameters })] })).toEqual(
      found,
    );
  });

  it('is one of a path’s list too, but not one of each list, which the operation replaces', () => {
    const parameter = [one<'parameter'>(X, QUERY)];
    const uses = [use('parameter', X)];
    const operation = [one<'operation'>(Z, { ...OPERATION, parameters: uses })];

    expect(faultsOf({ parameter, operation, 'path-item': itemOf(uses) })).toEqual([]);
    expect(faultsOf({ parameter, operation, 'path-item': itemOf([...uses, ...uses]) })).toEqual([
      fault('one parameter twice', 'path-item', W, step('p', 'query')),
    ]);
  });

  it('is told by its name and its place, and a header’s name has no case', () => {
    const other = { ...QUERY, name: 'P' };

    expect(faultsOfList(QUERY, other, HEADER)).toEqual([]);
    expect(faultsOfList(HEADER, { ...HEADER, name: 'P' })).toEqual([
      fault('one parameter twice', 'operation', Z, step('P', 'header')),
    ]);
  });
});

describe('one key with two entries', () => {
  const response = [one<'response'>(X, OK)];

  it('is a fault of a content', () => {
    const entry = { range: JSON_TYPE, media: use('media', W) };
    const content = [entry, { ...entry, range: range('text', 'plain') }, entry];
    const found = { step: 'media', range: JSON_TYPE } as const;
    const body = [one<'body'>(Y, { required: true, content, extensions: NOTHING })];

    expect(
      faultsOf({ body, response: [one<'response'>(X, { ...OK, content })], media: HELD_MEDIA }),
    ).toEqual([
      fault('one media type twice', 'body', Y, found),
      fault('one media type twice', 'response', X, found),
    ]);
  });

  it('is a fault of the responses', () => {
    const responses = [on(200), on(204), on(200)].map((status) => ({
      on: status,
      response: use('response', X),
    }));

    expect(
      faultsOf({ response, operation: [one<'operation'>(Y, { ...OPERATION, responses })] }),
    ).toEqual([fault('one status twice', 'operation', Y, { step: 'response', on: on(200) })]);
  });

  it('is a fault of the methods of a path', () => {
    const operations = ['get', 'put', 'get'].map((name) => ({
      method: method(name === 'put' ? 'put' : 'get'),
      operation: use('operation', X),
    }));

    expect(
      faultsOf({
        operation: [one(X, OPERATION)],
        'path-item': [one<'path-item'>(Y, { ...ITEM, operations })],
      }),
    ).toEqual([
      fault('one method twice', 'path-item', Y, { step: 'method', method: method('get') }),
    ]);
  });
});

describe('a tag', () => {
  const tagUnder = (id: DefinitionId, name: string, parent: DefinitionId) =>
    one<'tag'>(id, { name, parent: edge('tag', parent), extensions: NOTHING });

  it('is not under itself, at once or by way of others, and one under such a tag is none', () => {
    const tag = [
      tagUnder(X, 'x', Y),
      tagUnder(Y, 'y', X),
      tagUnder(Z, 'z', X),
      tagUnder(W, 'w', W),
    ];

    expect(faultsOf({ tag })).toEqual([X, Y, W].map((id) => fault('its own parent', 'tag', id)));
  });
});

describe('a variable of a server', () => {
  const parts = address('/', { variable: 'v' });
  const serverOf = (variables: Server['variables']): Server => ({
    address: parts,
    variables,
    extensions: NOTHING,
  });
  const CHOSEN = serverOf(new Map([['v', { default: 'b', allowed: ['a'], extensions: NOTHING }]]));
  const UNSAID = serverOf(NOTHING);
  const found = (says: string): object => ({ fault: says, address: parts, variable: 'v' });

  it('has a default among the values it may take', () => {
    expect(faultsOf({}, { servers: [CHOSEN] })).toEqual([found('server default not allowed')]);
  });

  it('is described, wherever the server is stated', () => {
    const says = [found('server variable not described')];
    const follow: Follow = {
      operation: edge('operation', X),
      parameters: [],
      server: UNSAID,
      extensions: NOTHING,
    };
    const operation = [one<'operation'>(X, OPERATION)];

    expect(faultsOf({}, { servers: [UNSAID] })).toEqual(says);
    expect(faultsOf({ operation: [one(X, { ...OPERATION, servers: [UNSAID] })] })).toEqual(says);
    expect(faultsOf({ 'path-item': [one(X, { ...ITEM, servers: [UNSAID] })] })).toEqual(says);
    expect(faultsOf({ operation, follow: [one<'follow'>(Y, follow)] })).toEqual(says);
  });

  it('may take any value where none is listed, and has a list of at least one', () => {
    const free = serverOf(new Map([['v', { default: 'b', extensions: NOTHING }]]));
    // @ts-expect-error -- a variable that may take no value has no meaning
    const none: Server['variables'] = new Map([
      ['v', { default: 'b', allowed: [], extensions: NOTHING }],
    ]);

    expect(faultsOf({}, { servers: [free] })).toEqual([]);
    expect(none.size).toBe(1);
  });
});

describe('what a link passes', () => {
  const faultsOfPassing = (value: Passed): unknown => {
    const follow: Follow = {
      operation: edge('operation', X),
      parameters: [{ name: 'id', value }],
      body: value,
      extensions: NOTHING,
    };
    return faultsOf({ operation: [one(X, OPERATION)], follow: [one<'follow'>(Y, follow)] });
  };
  const constant = (value: string): Passed => ({
    passed: 'constant',
    value: { kind: 'string', value },
  });
  const inBoth = (says: string): readonly object[] => [
    fault(says, 'follow', Y, { step: 'field', name: 'id' }),
    fault(says, 'follow', Y, { step: 'body' }),
  ];

  it.each(['$url', '$response.body#/1', 'a{$url}'])(
    'is no constant where its text is read at run time: %s',
    (text) => {
      expect(faultsOfPassing(constant(text))).toEqual(inBoth('a reading held as text'));
    },
  );

  it.each<readonly (string | Runtime)[]>([['a', '{$url}', URL], ['a{$url}', URL], ['$url']])(
    'is no text that holds a reading: %j',
    (...parts) => {
      const found = faultsOfPassing({ passed: 'text', parts });

      expect(found).toEqual(expect.arrayContaining([...inBoth('a reading held as text')]));
    },
  );

  it.each([[['a', 'b', URL]], [['', URL]], [[]]])('is in one piece: %j', (parts) => {
    expect(faultsOfPassing({ passed: 'text', parts })).toEqual(inBoth('text in pieces'));
  });

  it.each<Passed>([
    constant('$other'),
    constant('url'),
    { passed: 'text', parts: ['a', URL, 'b', URL, URL] },
    { passed: 'runtime', value: URL },
  ])('has no fault where each has its form: %j', (value) => {
    expect(faultsOfPassing(value)).toEqual([]);
  });

  it('holds each step into a body as text, so that one step has one value', () => {
    // @ts-expect-error -- what a step is of, an object or an array, is known at run time
    const number: Runtime = { from: 'response', part: { of: 'body', steps: [1] } };

    expect(number.from).toBe('response');
  });
});

describe('the address of a callback', () => {
  it('is held in one piece between its readings, and by its place among the calls', () => {
    const item = use('path-item', X);
    const calls = [['/a'], ['/a', '/b'], [URL], ['{$url}']].map((to) => ({ to, item }));
    const callback = [one<'callback'>(Y, { calls, extensions: NOTHING })];

    expect(faultsOf({ callback, 'path-item': [one(X, ITEM)] })).toEqual([
      fault('text in pieces', 'callback', Y, { step: 'call', index: 1 }),
      fault('a reading held as text', 'callback', Y, { step: 'call', index: 3 }),
    ]);
  });
});

describe('how a part of a body is written', () => {
  const NAMED: Step = { step: 'encoding' };
  const bare: Encoding = { headers: NOTHING, extensions: NOTHING };
  const mediaWith = (encoding: Encoding): Root =>
    describing(
      {},
      {
        media: [
          one<'media'>(X, {
            ...MEDIA,
            encodings: { by: 'name', names: new Map([['p', encoding]]) },
          }),
        ],
      },
    );

  it('is held for a form and for other content, where both are stated', () => {
    const both: Encoding = { ...bare, styled: styled('form'), ranges: [range('text', 'csv')] };

    expect(faultsIn(mediaWith(both))).toEqual([]);
  });

  it('tells one that states no media type from one that states what a reader would supply', () => {
    const said: Encoding = { ...bare, ranges: [range('text', 'plain'), JSON_TYPE] };

    expect(mediaWith(said)).not.toEqual(mediaWith(bare));
  });

  it('states at least one media type, where it states any', () => {
    // @ts-expect-error -- a part that may be of no media type has no meaning
    const none: Encoding = { ...bare, ranges: [] };

    expect(none.ranges).toEqual([]);
  });

  it('has a style of the query, at any depth', () => {
    const odd: Encoding = { ...bare, styled: styled('simple') };
    const within: Encoding = {
      ...bare,
      within: { by: 'position', positions: [bare, odd], after: odd },
    };
    const at_p: Step = { step: 'field', name: 'p' };

    expect(faultsIn(mediaWith(odd))).toEqual([
      fault('style of another place', 'media', X, NAMED, at_p),
    ]);
    expect(faultsIn(mediaWith(within))).toEqual([
      fault('style of another place', 'media', X, NAMED, at_p, NAMED, {
        step: 'position',
        index: 1,
      }),
      fault('style of another place', 'media', X, NAMED, at_p, NAMED, { step: 'after' }),
    ]);
  });
});

describe('a way to be let in', () => {
  const schemeOf = (name: string): Partial<Definitions> => ({
    scheme: [
      one<'scheme'>(X, { deprecated: false, by: { scheme: 'http', name }, extensions: NOTHING }),
    ],
  });

  it('of HTTP has its name in small letters, as their case says nothing', () => {
    expect(faultsOf(schemeOf('bearer'))).toEqual([]);
    expect(faultsOf(schemeOf('Bearer'))).toEqual([fault('scheme by another name', 'scheme', X)]);
  });
});

describe('words at a use', () => {
  it('are some words, and are those the part itself can have', () => {
    const { edge: response } = use('response', X);
    const { edge: media } = use('media', X);
    const { edge: header } = use('header', X);
    // @ts-expect-error -- no words are said by leaving them out
    const none: Defined<'operation'>['is']['body'] = { edge: use('body', X).edge, instead: {} };
    // @ts-expect-error -- a media type has no words
    const ofMedia: ReturnType<typeof use<'media'>> = { edge: media, instead: { summary: 's' } };
    // @ts-expect-error -- a header has no summary
    const ofHeader: ReturnType<typeof use<'header'>> = { edge: header, instead: { summary: 's' } };
    const held: ReturnType<typeof use<'response'>> = { edge: response, instead: { summary: 's' } };

    expect([none, ofMedia, ofHeader, held]).toHaveLength(4);
  });
});

it('a document with none of these has no fault', () => {
  const root = describing({}, { shape: [one(X, NUMBER)] });

  expect([root.resources[0]?.id, faultsIn(root)]).toEqual([DOCUMENT, []]);
});

describe('a place gives a part the name the part has', () => {
  const placed = { step: 'parameter', name: 'q', location: 'query' } as const;
  const says = 'another name than its place gives';

  it.each<[string, Step, 'parameter' | 'tag', boolean]>([
    ['a parameter of its own name', placed, 'parameter', false],
    ['a parameter of another name', { ...placed, name: 'z' }, 'parameter', true],
    ['a parameter of another location', { ...placed, location: 'cookie' }, 'parameter', true],
    ['a component, which is filed under any name', filed('parameter', 'z'), 'parameter', false],
    ['a tag of its own name', filed('tag', 'q'), 'tag', false],
    ['a tag of another name', filed('tag', 'z'), 'tag', true],
  ])('%s', (_what, step, kind, isFault) => {
    const id = at(step);
    const held: Partial<Definitions> =
      kind === 'tag'
        ? { tag: [one<'tag'>(id, { name: 'q', extensions: NOTHING })] }
        : { parameter: [one<'parameter'>(id, { ...QUERY, name: 'q' })] };

    expect(faultsOf(held)).toEqual(isFault ? [fault(says, kind, id)] : []);
  });
});
