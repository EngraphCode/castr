/**
 * The addresses of the printed module: every schema of a document is at each address its
 * source gives it, and at no other, and the compiler knows what is there.
 *
 * Each schema here lists two texts of its own, so that one found at another's address shows.
 */

import { rmSync } from 'node:fs';
import { join } from 'node:path';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  createProgram,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
} from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { NONE, array, at, fields, named, object, ref } from '../../../build.js';
import { NOTHING, method, on, range } from '../../../build-boundary.js';
import { constantOf } from '../../../exact.js';
import type { DefinitionId, Method, ParameterLocation, Shape, Status } from '../../../model.js';
import type { Defined, Definitions, Root, RootCarried, RootContent } from '../../../root.js';

import { readMediaType } from '../../grammar/media-type.js';
import { document, folderOf, held, loadFrom, printed, schemaAt, use } from './by-hand.js';
import { writeZodModule } from './module.js';

function own(name: string): Shape {
  return { kind: 'values', values: [constantOf(name), constantOf('other')] };
}

function carriedBy(shape: Shape): RootCarried {
  return { by: 'shape', shape, styled: { style: 'simple', explode: false, reserved: false } };
}

const CARRIER = { deprecated: false, examples: NOTHING, extensions: NOTHING };

function parameter(id: string, name: string, location: ParameterLocation): Defined<'parameter'> {
  const carried = carriedBy(own(id));
  const is = { ...CARRIER, name, location, required: true, mayBeEmpty: false, carried };
  return held<'parameter'>(id, is);
}

function content(text: string, media: string): RootContent {
  const range = readMediaType(text);
  if (!range.ok) {
    throw new Error('not a media type', { cause: range.error });
  }
  return { range: range.value, media: use('media', media) };
}

function media(id: string, whole: Shape = own(id)): Defined<'media'> {
  return held<'media'>(id, { whole, examples: NOTHING, extensions: NOTHING });
}

function response(id: string, more: Partial<Defined<'response'>['is']> = {}): Defined<'response'> {
  const empty = { headers: NOTHING, content: [], follows: NOTHING, extensions: NOTHING };
  return held<'response'>(id, { ...empty, ...more });
}

function operation(name: string, more: Partial<Defined<'operation'>['is']>): Defined<'operation'> {
  return held<'operation'>(name, {
    name,
    tags: [],
    parameters: [],
    responses: [],
    callbacks: NOTHING,
    responsesExtensions: NOTHING,
    deprecated: false,
    extensions: NOTHING,
    ...more,
  });
}

const CLIENT_FAULT: Status = { status: 'class', hundreds: 4 };
const REST: Status = { status: 'rest' };

const DEFINITIONS = {
  shape: [
    { ...held<'shape'>('a.B', own('a.B')), aliases: ['A b', 'a.B'] },
    held<'shape'>('only a.B', ref(at(named('a.B')))),
    held<'shape'>(
      'both',
      object({
        fields: fields({ one: ref(at(named('only a.B'))), two: ref(at(named('a.B'))) }, ['one']),
        rest: NONE,
      }),
    ),
  ],
  'path-item': [
    held<'path-item'>('/items', {
      parameters: [use('parameter', 'shared subject'), use('parameter', 'shared limit')],
      operations: [
        { method: method('get'), operation: use('operation', 'list') },
        { method: method('post'), operation: use('operation', 'add') },
      ],
      extensions: NOTHING,
    }),
  ],
  operation: [
    {
      ...operation('list', {
        parameters: [use('parameter', 'own limit'), use('parameter', 'limit header')],
        responses: [
          { on: on(200), response: use('response', 'listed') },
          { on: on(302), response: use('response', 'moved') },
          { on: CLIENT_FAULT, response: use('response', 'fault') },
          { on: REST, response: use('response', 'fault') },
        ],
      }),
      aliases: ['old list'],
    },
    operation('add', {
      body: use('body', 'sent'),
      responses: [{ on: on(200), response: use('response', 'added') }],
    }),
  ],
  parameter: [
    parameter('shared subject', 'subject', 'path'),
    parameter('shared limit', 'limit', 'query'),
    parameter('own limit', 'limit', 'query'),
    parameter('limit header', 'limit', 'header'),
  ],
  header: [
    held<'header'>('location', {
      ...CARRIER,
      required: false,
      carried: carriedBy(own('location')),
    }),
    held<'header'>('trace', {
      ...CARRIER,
      required: false,
      carried: { by: 'media', range: range('text', 'plain'), media: use('media', 'traced') },
    }),
  ],
  body: [
    held<'body'>('sent', {
      required: true,
      content: [content('application/json', 'new'), content('a/b; c="d"', 'newer')],
      extensions: NOTHING,
    }),
  ],
  media: [
    media('all', array({ after: own('all') })),
    media('fault'),
    media('new'),
    media('newer'),
    media('traced'),
    media('one'),
  ],
  response: [
    response('listed', { content: [content('application/json', 'all')] }),
    response('moved', {
      headers: new Map([
        ['Location', use('header', 'location')],
        ['X-Trace', use('header', 'trace')],
      ]),
    }),
    response('fault', { content: [content('application/json', 'fault')] }),
    response('added', { content: [content('application/json', 'one')] }),
  ],
} satisfies Partial<Definitions>;

/** Every address of a loaded module, and the first text its schema lists. */
function addresses(
  value: unknown,
  path: readonly string[] = [],
): readonly (readonly [string, string | undefined])[] {
  if (value instanceof z.ZodType) {
    const schema = value instanceof z.ZodArray ? value.element : value;
    return [
      [path.join(' > '), schema instanceof z.ZodEnum ? String(schema.options[0]) : undefined],
    ];
  }
  const entries = typeof value === 'object' && value !== null ? Object.entries(value) : [];
  return entries.length === 0
    ? [[path.join(' > '), 'nothing']]
    : entries.flatMap(([key, member]) => addresses(member, [...path, key]));
}

type At = (registry: string) => string;
const byPlace =
  (method: string): At =>
  (registry) =>
    `${registry} > /items > ${method}`;
const byName =
  (name: string): At =>
  (registry) =>
    `operations > ${name} > ${registry}`;

const OF_LIST = (of: At): readonly (readonly [string, string | undefined])[] => [
  [`${of('parameters')} > query > limit`, 'own limit'],
  [`${of('parameters')} > header > limit`, 'limit header'],
  [`${of('parameters')} > path > subject`, 'shared subject'],
  [`${of('bodies')}`, 'nothing'],
  [`${of('responses')} > 200 > application/json`, 'all'],
  [`${of('responses')} > 302`, 'nothing'],
  [`${of('responses')} > 4XX > application/json`, 'fault'],
  [`${of('responses')} > default > application/json`, 'fault'],
  [`${of('headers')} > 200`, 'nothing'],
  [`${of('headers')} > 302 > Location`, 'location'],
  [`${of('headers')} > 302 > X-Trace`, 'traced'],
  [`${of('headers')} > 4XX`, 'nothing'],
  [`${of('headers')} > default`, 'nothing'],
];

const OF_ADD = (of: At): readonly (readonly [string, string | undefined])[] => [
  [`${of('parameters')} > path > subject`, 'shared subject'],
  [`${of('parameters')} > query > limit`, 'shared limit'],
  [`${of('bodies')} > application/json`, 'new'],
  [`${of('bodies')} > a/b;c=d`, 'newer'],
  [`${of('responses')} > 200 > application/json`, 'one'],
  [`${of('headers')} > 200`, 'nothing'],
];

const CHECK = `
import { bodies, components, operations, responses } from './module';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const element = responses['/items'].get['200']['application/json'].element.options;
export const ofElement: Same<typeof element, ('all' | 'other')[]> = true;
const optional = components.both.shape.two.unwrap().options;
export const ofOptional: Same<typeof optional, ('a.B' | 'other')[]> = true;
const reference = components['only a.B'].options;
export const ofReference: Same<typeof reference, ('a.B' | 'other')[]> = true;
const shared = operations['old list'].parameters.path.subject.options;
export const ofShared: Same<typeof shared, ('shared subject' | 'other')[]> = true;
const sent = bodies['/items'].post['application/json'].options;
export const ofSent: Same<typeof sent, ('new' | 'other')[]> = true;
`;
const WRONG = `
import { responses } from './module';
export const absent = responses['/items'].post['302'];
export const other: 'all'[] = operations.list.responses['200']['application/json'].element.options;
`;

function objections(folder: string, name: string): readonly string[] {
  const program = createProgram([join(folder, name)], {
    strict: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    lib: ['lib.esnext.d.ts'],
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    types: [],
    skipLibCheck: true,
  });
  return getPreEmitDiagnostics(program).map(({ messageText }) =>
    flattenDiagnosticMessageText(messageText, ' '),
  );
}

describe('the addresses of a printed module', () => {
  let folder = '';
  let loaded: unknown;

  beforeAll(async () => {
    const text = printed(document(DEFINITIONS));
    folder = folderOf({
      'module.mjs': text,
      'module.ts': text,
      'check.ts': CHECK,
      'wrong.ts': WRONG,
    });
    loaded = await loadFrom(folder, 'module.mjs');
  });

  afterAll(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  it('are those its source gives, each with its own schema', () => {
    const found = new Map(addresses(loaded));

    expect(found).toEqual(
      new Map<string, string | undefined>([
        ['components > a.B', 'a.B'],
        ['components > A b', 'a.B'],
        ['components > only a.B', 'a.B'],
        ['components > both', undefined],
        ...OF_LIST(byPlace('get')),
        ...OF_LIST(byName('list')),
        ...OF_LIST(byName('old list')),
        ...OF_ADD(byPlace('post')),
        ...OF_ADD(byName('add')),
      ]),
    );
  });

  it('keep a schema that only refers to another apart from it, and one schema of two names one', () => {
    const target = schemaAt(loaded, 'components', 'a.B');
    const referrer = schemaAt(loaded, 'components', 'only a.B');
    const both = schemaAt(loaded, 'components', 'both');
    const { one, two } = both instanceof z.ZodObject ? both.shape : {};

    expect(referrer).not.toBe(target);
    expect(schemaAt(loaded, 'components', 'A b')).toBe(target);
    expect(one).toBe(referrer);
    expect(two instanceof z.ZodExactOptional ? two.unwrap() : undefined).toBe(target);
  });

  it('by a name lead to what is at the path and method, and to no copy of it', () => {
    const schema = ['200', 'application/json'];
    const first = schemaAt(loaded, 'responses', '/items', 'get', ...schema);

    for (const name of ['list', 'old list']) {
      expect(schemaAt(loaded, 'operations', name, 'responses', ...schema)).toBe(first);
    }
  });

  it('have types that go as deep as the schemas do', () => {
    expect(objections(folder, 'check.ts')).toEqual([]);
    expect(objections(folder, 'wrong.ts')).toHaveLength(2);
  });
});

describe('a schema with no address is refused, with its place in the model', () => {
  function refusals(
    change: Partial<Definitions>,
  ): readonly (readonly [string, DefinitionId['place']])[] {
    const written = writeZodModule(document({ ...DEFINITIONS, ...change }));
    return written.ok
      ? []
      : written.error.map(({ why, at: { definition } }) => [why.because, definition.place]);
  }

  it('where nothing uses the part it is in', () => {
    expect(refusals({ media: [...DEFINITIONS.media, media('unused')] })).toEqual([
      ['a part that no operation uses', [named('unused')]],
    ]);
    const alone = DEFINITIONS['path-item'].map((one) => ({
      ...one,
      is: { ...one.is, parameters: [] },
    }));
    expect(refusals({ 'path-item': alone })).toEqual([
      ['a part that no operation uses', [named('shared subject')]],
      ['a part that no operation uses', [named('shared limit')]],
    ]);
  });

  it('where the part it is in has names of its own', () => {
    const body = DEFINITIONS.body.map((one) => ({ ...one, aliases: ['Sent'] }));

    expect(refusals({ body })).toEqual([['the other names of a part', [named('sent')]]]);
  });

  it('where another definition has its name, or one of its other names', () => {
    const again = { ...held<'shape'>('again', own('again')), aliases: ['A b'] };
    const twice = { ...operation('list', {}), id: at(named('list again')) };
    const item = held<'path-item'>('/again', {
      parameters: [],
      operations: [{ method: method('get'), operation: use('operation', 'list again') }],
      extensions: NOTHING,
    });

    expect(refusals({ shape: [...DEFINITIONS.shape, again] })).toEqual([
      ['two definitions of one name', [named('again')]],
    ]);
    expect(
      refusals({
        operation: [...DEFINITIONS.operation, twice],
        'path-item': [...DEFINITIONS['path-item'], item],
      }),
    ).toEqual([['two definitions of one name', [named('list again')]]]);
  });

  it('where an operation has two parameters of one name in one place', () => {
    const parameters = [use('parameter', 'own limit'), use('parameter', 'twin')];

    expect(
      refusals({
        parameter: [...DEFINITIONS.parameter, parameter('twin', 'limit', 'query')],
        operation: DEFINITIONS.operation.map((one) =>
          one.is.name === 'list' ? { ...one, is: { ...one.is, parameters } } : one,
        ),
      }),
    ).toEqual([['two schemas of one name', [named('list')]]]);
  });
});

describe('an operation its source gives no name', () => {
  const unnamed: Defined<'operation'> = {
    ...operation('', { body: use('body', 'sent') }),
    id: at(named('copied')),
  };
  const { name: _name, ...is } = unnamed.is;
  const definitions: Partial<Definitions> = {
    operation: [{ ...unnamed, is }],
    body: DEFINITIONS.body,
    media: [media('new'), media('newer')],
  };
  const itemAt = (name: string, ...methods: readonly Method[]): Defined<'path-item'> =>
    held<'path-item'>(name, {
      parameters: [],
      operations: methods.map((one) => ({ method: one, operation: use('operation', 'copied') })),
      extensions: NOTHING,
    });
  const refusals = (root: Root) => {
    const written = writeZodModule(root);
    return written.ok
      ? []
      : written.error.map(({ why, at: place }) => [why.because, place.definition]);
  };

  it('is at its path and method, though the method is one no format names', async () => {
    const copy: Method = { method: 'other', token: 'COPY' };
    const folder = folderOf({
      'module.mjs': printed(document({ ...definitions, 'path-item': [itemAt('/items', copy)] })),
    });
    const found = new Map(addresses(await loadFrom(folder, 'module.mjs')));
    rmSync(folder, { recursive: true, force: true });

    expect(found.get('bodies > /items > COPY > application/json')).toBe('new');
    expect(found.get('operations')).toBe('nothing');
  });

  it('is at each place it is used, where one name for two places is refused', () => {
    const items = [itemAt('/items', method('get'), method('post'))];
    const twice = { ...definitions, 'path-item': items };

    expect(refusals(document(twice))).toEqual([]);
    expect(refusals(document({ ...twice, operation: [{ ...unnamed, aliases: [] }] }))).toEqual([
      ['one name of an operation at two places', unnamed.id],
    ]);
  });

  it('is refused in a webhook, which no path leads to', () => {
    const root = document({ ...definitions, 'path-item': [itemAt('new item', method('post'))] });
    if (root.entry.entry !== 'api') {
      throw new Error('the document is no API');
    }
    const webhooks = new Map([['new item', use('path-item', 'new item')]]);
    const api = { ...root.entry.api, paths: [], webhooks };

    expect(refusals({ ...root, entry: { entry: 'api', api } })).toEqual([
      ['an operation at no path', unnamed.id],
    ]);
  });
});
