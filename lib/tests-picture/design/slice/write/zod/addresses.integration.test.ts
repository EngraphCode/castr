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
import type { DefinitionId, ParameterLocation, Shape, Status } from '../../../model.js';
import type { Defined, Definitions, RootCarried, RootContent } from '../../../root.js';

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

const OF_LIST = (name: string): readonly (readonly [string, string | undefined])[] => [
  [`parameters > ${name} > query > limit`, 'own limit'],
  [`parameters > ${name} > header > limit`, 'limit header'],
  [`parameters > ${name} > path > subject`, 'shared subject'],
  [`bodies > ${name}`, 'nothing'],
  [`responses > ${name} > 200 > application/json`, 'all'],
  [`responses > ${name} > 302`, 'nothing'],
  [`responses > ${name} > 4XX > application/json`, 'fault'],
  [`responses > ${name} > default > application/json`, 'fault'],
  [`headers > ${name} > 200`, 'nothing'],
  [`headers > ${name} > 302 > Location`, 'location'],
  [`headers > ${name} > 302 > X-Trace`, 'traced'],
  [`headers > ${name} > 4XX`, 'nothing'],
  [`headers > ${name} > default`, 'nothing'],
];

const CHECK = `
import { bodies, components, parameters, responses } from './module';

type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const element = responses.list['200']['application/json'].element.options;
export const ofElement: Same<typeof element, ('all' | 'other')[]> = true;
const optional = components.both.shape.two.unwrap().options;
export const ofOptional: Same<typeof optional, ('a.B' | 'other')[]> = true;
const reference = components['only a.B'].options;
export const ofReference: Same<typeof reference, ('a.B' | 'other')[]> = true;
const shared = parameters['old list'].path.subject.options;
export const ofShared: Same<typeof shared, ('shared subject' | 'other')[]> = true;
const sent = bodies.add['application/json'].options;
export const ofSent: Same<typeof sent, ('new' | 'other')[]> = true;
`;
const WRONG = `
import { responses } from './module';
export const absent = responses.add['302'];
export const other: 'all'[] = responses.list['200']['application/json'].element.options;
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
        ...OF_LIST('list'),
        ...OF_LIST('old list'),
        ['parameters > add > path > subject', 'shared subject'],
        ['parameters > add > query > limit', 'shared limit'],
        ['bodies > add > application/json', 'new'],
        ['bodies > add > a/b;c=d', 'newer'],
        ['responses > add > 200 > application/json', 'one'],
        ['headers > add > 200', 'nothing'],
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
      : written.error.map(({ why, at: { definition } }) => [why, definition.place]);
  }

  it('where nothing uses the part it is in', () => {
    expect(refusals({ media: [...DEFINITIONS.media, media('unused')] })).toEqual([
      ['a part that no operation uses', [named('unused')]],
    ]);
    expect(refusals({ 'path-item': [] })).toEqual([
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

    expect(refusals({ shape: [...DEFINITIONS.shape, again] })).toEqual([
      ['two definitions of one name', [named('again')]],
    ]);
    expect(refusals({ operation: [...DEFINITIONS.operation, twice] })).toEqual([
      ['two definitions of one name', [named('list again')]],
    ]);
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
