/**
 * The JSON Schema writer, from shapes written by hand to what Ajv decides by its output.
 *
 * Each form stands beside the raw schema it stands for. The judge closes the raw schema
 * and samples it, and owes nothing to the model; the written schema must decide every
 * sample as the judge does.
 */

import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';

import {
  EVERY,
  NONE,
  NUMBER,
  STRING,
  all,
  array,
  at,
  closed,
  fields,
  named,
  object,
  ref,
} from '../../../build.js';
import { NOTHING, method, on, range } from '../../../build-boundary.js';
import { constantOf, exact } from '../../../exact.js';
import type { AtLeastOne, Shape, Step } from '../../../model.js';
import type { Definitions } from '../../../root.js';
import { eachOf } from '../../../shapes.js';
import { judge } from '../../proof/samples.js';
import type { Result } from '../../result.js';
import { document, held, use } from '../zod/by-hand.js';

import { alone, together, writeJsonSchemas } from './document.js';
import type { JsonSchemas } from './document.js';
import type { JsonSchema } from './scope.js';

function given<T>(result: Result<T, unknown>): T {
  if (!result.ok) {
    throw new Error('refused', { cause: result.error });
  }
  return result.value;
}

function written(definitions: Partial<Definitions>): JsonSchemas {
  return given(writeJsonSchemas(document(definitions)));
}

/** The schema at an address that there is. */
function whole(schemas: JsonSchemas, ...address: readonly string[]): JsonSchema {
  return given(alone(schemas, ...address));
}

/** What Ajv decides by a schema, as it is after its trip through JSON text. */
function decides(schema: JsonSchema): (value: unknown) => boolean {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, ownProperties: true });
  addFormats.default(ajv);
  const validate = ajv.compile(JSON.parse(JSON.stringify(schema)));
  return (value) => validate(value);
}

function listed(...values: AtLeastOne<string>): Shape {
  return { kind: 'values', values: eachOf(values, constantOf) };
}

function shut(shapes: Record<string, Shape>, required: readonly string[] = []): Shape {
  return object({ fields: fields(shapes, required), rest: NONE });
}

const AWKWARD = 'error.BAD/REQUEST ~%25 é';
const COMPONENTS = {
  [AWKWARD]: {
    type: 'object',
    properties: { code: { type: 'string' } },
    required: ['code'],
    additionalProperties: false,
  },
  unused: { type: 'string' },
};
const NAMED = [
  held<'shape'>(AWKWARD, shut({ code: STRING }, ['code'])),
  held<'shape'>('unused', STRING),
];

const BRANCH = (key: string) => ({
  type: 'object',
  properties: { [key]: { type: 'string' }, both: { type: 'number' } },
  required: [key],
});
const OPEN_BRANCH = (key: string): Shape =>
  object({ fields: fields({ [key]: STRING, both: NUMBER }, [key]) });
const SHUT_BRANCH = (key: string): Shape => shut({ [key]: STRING, both: NUMBER }, [key]);

/** The forms Oak's document has, each as its source writes it and as the model holds it. */
const FORMS: readonly (readonly [string, object, Shape])[] = [
  ['text', { type: 'string' }, STRING],
  ['a number', { type: 'number' }, NUMBER],
  ['true or false', { type: 'boolean' }, { kind: 'by-kind', kinds: { boolean: 'any' } }],
  ['null', { type: 'null' }, { kind: 'by-kind', kinds: { null: 'any' } }],
  [
    'text or null',
    { type: ['string', 'null'] },
    { kind: 'by-kind', kinds: { string: 'any', null: 'any' } },
  ],
  [
    'a greatest number',
    { type: 'number', maximum: 2.5 },
    {
      kind: 'by-kind',
      kinds: { number: { most: { value: exact(25n, -1n), exclusive: false } } },
    },
  ],
  [
    'an address',
    { type: 'string', format: 'uri' },
    { kind: 'by-kind', kinds: { string: { format: { name: 'uri', whose: 'shared' } } } },
  ],
  ['one text', { type: 'string', const: 'a' }, listed('a')],
  ['one of some texts', { type: 'string', enum: ['a', 'b'] }, listed('a', 'b')],
  ['a list', { type: 'array', items: { type: 'number' } }, array({ after: NUMBER })],
  [
    'a list with a least length',
    { type: 'array', items: { type: 'number' }, minItems: 2 },
    array({ after: NUMBER, length: { least: 2n } }),
  ],
  [
    'a closed object',
    {
      type: 'object',
      properties: { a: { type: 'string' }, b: { type: 'number' } },
      required: ['a'],
      additionalProperties: false,
    },
    shut({ a: STRING, b: NUMBER }, ['a']),
  ],
  [
    'a closed object that requires nothing',
    { type: 'object', properties: { a: { type: 'string' } }, additionalProperties: false },
    shut({ a: STRING }),
  ],
  [
    'an object whose closure was supplied',
    { type: 'object', properties: { a: { type: 'string' } }, required: ['a'] },
    closed(object({ fields: fields({ a: STRING }, ['a']) })),
  ],
  [
    'an object of any keys, each value of one shape',
    {
      type: 'object',
      propertyNames: { type: 'string' },
      additionalProperties: { type: 'number' },
    },
    object({ names: STRING, rest: NUMBER }),
  ],
  [
    'a reference',
    { $ref: '#/components/schemas/error.BAD~1REQUEST%20~0%2525%20%C3%A9' },
    ref(at(named(AWKWARD))),
  ],
  [
    'any of some shapes',
    { anyOf: [{ type: 'string' }, { type: 'null' }] },
    { kind: 'some', of: [STRING, { kind: 'by-kind', kinds: { null: 'any' } }] },
  ],
  [
    'an object beside exactly one of some closed objects',
    {
      type: 'object',
      oneOf: [
        { ...BRANCH('a'), additionalProperties: false },
        { ...BRANCH('b'), additionalProperties: false },
      ],
    },
    all(object({}), { kind: 'one', of: [SHUT_BRANCH('a'), SHUT_BRANCH('b')] }),
  ],
];

/** A form that Oak's document has not. */
const OTHERS: readonly (readonly [string, object, Shape])[] = [
  [
    'an object whose keys may have any name',
    { type: 'object', propertyNames: true, additionalProperties: { type: 'number' } },
    object({ names: EVERY, rest: NUMBER }),
  ],
];

/** The same object beside a choice, where the model closes the whole and not its branches. */
const CLOSED_AS_A_WHOLE: readonly (readonly [string, object, Shape])[] = [
  [
    'by the model',
    { type: 'object', anyOf: [BRANCH('a'), BRANCH('b')] },
    closed(all(object({}), { kind: 'some', of: [OPEN_BRANCH('a'), OPEN_BRANCH('b')] })),
  ],
  [
    'by the model, with no type stated',
    { anyOf: [BRANCH('a'), BRANCH('b')] },
    closed({ kind: 'some', of: [OPEN_BRANCH('a'), OPEN_BRANCH('b')] }),
  ],
];

describe('a written schema, standing alone', () => {
  it('is of every form there is in Oak’s document', () => {
    expect(FORMS).toHaveLength(18);
  });

  it.each([...FORMS, ...OTHERS, ...CLOSED_AS_A_WHOLE])(
    'decides as its source does: %s',
    (_form, source, shape) => {
      const schemas = written({ shape: [held('it', shape), ...NAMED] });
      const decide = decides(whole(schemas, 'components', 'it'));
      const { samples } = judge(source, COMPONENTS);

      expect(samples.filter(({ value, accepted }) => decide(value) !== accepted)).toEqual([]);
    },
  );

  it('closes an object beside a choice as a whole, and any other object by itself', () => {
    const [[, , beside] = ['', {}, NONE]] = CLOSED_AS_A_WHOLE;
    const schemas = written({
      shape: [held('beside', beside), held('plain', closed(object({ fields: fields({}) })))],
    });

    expect(whole(schemas, 'components', 'beside')).toMatchObject({ unevaluatedProperties: false });
    expect(whole(schemas, 'components', 'beside')).not.toHaveProperty('additionalProperties');
    expect(whole(schemas, 'components', 'plain')).toMatchObject({ additionalProperties: false });
    expect(whole(schemas, 'components', 'plain')).not.toHaveProperty('unevaluatedProperties');
  });

  it('keeps names, references and what is said, with only the definitions it uses', () => {
    const said: Shape = {
      kind: 'said',
      said: {
        title: 'A list',
        description: 'Of failures',
        default: constantOf([]),
        examples: [constantOf([{ code: 'a' }]), constantOf(null)],
      },
      of: array({ after: ref(at(named('link'))) }),
    };
    const schemas = written({
      shape: [held('it', said), held('link', ref(at(named(AWKWARD)))), ...NAMED],
    });

    expect(whole(schemas, 'components', 'it')).toEqual({
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      title: 'A list',
      description: 'Of failures',
      default: [],
      examples: [[{ code: 'a' }], null],
      type: 'array',
      items: { $ref: '#/$defs/link' },
      $defs: {
        link: { $ref: '#/$defs/error.BAD~1REQUEST%20~0%2525%20%C3%A9' },
        [AWKWARD]: {
          type: 'object',
          properties: { code: { type: 'string' } },
          required: ['code'],
          additionalProperties: false,
        },
      },
    });
  });

  it('may hold itself, and may have a key that every object inherits', () => {
    const tree = shut({ below: array({ after: ref(at(named('tree'))) }) });
    const inherited = object({
      fields: new Map([
        ['__proto__', { presence: 'required', shape: STRING }],
        ['constructor', { presence: 'optional', shape: STRING }],
      ]),
      rest: NONE,
    });
    const schemas = written({ shape: [held('tree', tree), held('inherited', inherited)] });
    const decide = decides(whole(schemas, 'components', 'tree'));

    expect(decide({ below: [{ below: [] }, {}] })).toBe(true);
    expect(decide({ below: [{ above: [] }] })).toBe(false);
    expect(JSON.stringify(whole(schemas, 'components', 'inherited'))).toContain(
      '"properties":{"__proto__":{"type":"string"},"constructor":{"type":"string"}},"required":["__proto__"]',
    );
  });
});

describe('schemas by address', () => {
  const failure = ref(at(named(AWKWARD)));
  const carried = {
    by: 'shape',
    shape: listed('art', 'maths'),
    styled: { style: 'simple', explode: false, reserved: false },
  } as const;
  const part = { examples: NOTHING, extensions: NOTHING };
  const json = (media: string) => [
    { range: range('application', 'json'), media: use('media', media) },
  ];
  const schemas = written({
    shape: NAMED,
    'path-item': [
      held('/sent', {
        parameters: [],
        operations: [{ method: method('post'), operation: use('operation', 'operation') }],
        extensions: NOTHING,
      }),
    ],
    operation: [
      held('operation', {
        name: 'send',
        tags: [],
        parameters: [use('parameter', 'subject')],
        body: use('body', 'sent'),
        responses: [{ on: on(400), response: use('response', 'failed') }],
        callbacks: NOTHING,
        responsesExtensions: NOTHING,
        deprecated: false,
        extensions: NOTHING,
      }),
    ],
    parameter: [
      held('subject', {
        ...part,
        name: 'subject',
        location: 'path',
        required: true,
        deprecated: false,
        mayBeEmpty: false,
        carried,
      }),
    ],
    body: [held('sent', { required: true, content: json('sent'), extensions: NOTHING })],
    response: [
      held('failed', {
        headers: new Map([['Reason', use('header', 'reason')]]),
        content: json('failed'),
        follows: NOTHING,
        extensions: NOTHING,
      }),
    ],
    header: [held('reason', { ...part, required: false, deprecated: false, carried })],
    media: [
      held('sent', { ...part, whole: array({ after: failure }) }),
      held('failed', { ...part, whole: failure }),
    ],
  });
  const SUBJECT = ['parameters', '/sent', 'post', 'path', 'subject'];
  const SENT = ['bodies', '/sent', 'post', 'application/json'];

  it('are where the Zod module has them', () => {
    const subject = { type: 'string', enum: ['art', 'maths'] };

    expect(whole(schemas, ...SUBJECT)).toMatchObject(subject);
    expect(whole(schemas, ...SUBJECT)).not.toHaveProperty('$defs');
    expect(whole(schemas, 'operations', 'send', 'headers', '400', 'Reason')).toMatchObject(subject);
    for (const [address, value] of [
      [SENT, [{ code: 'a' }]],
      [['operations', 'send', 'responses', '400', 'application/json'], { code: 'a' }],
    ] as const) {
      const decide = decides(whole(schemas, ...address));
      expect([decide(value), decide({ code: 1 }), decide([{}])]).toEqual([true, false, false]);
    }
    const unknown: readonly (readonly [readonly string[], number])[] = [
      [['bodies', '/sent', 'post'], 3],
      [['bodies', '/sent', 'post', 'toString'], 3],
      [['bodies', 'lost', 'a/b'], 1],
      [[...SENT, 'more'], 4],
    ];
    for (const [address, known] of unknown) {
      const error = [{ kind: 'UNKNOWN-ADDRESS', address, known }];
      expect(alone(schemas, ...address)).toEqual({ ok: false, error });
      expect(
        together(
          schemas,
          new Map<string, readonly string[]>([
            ['it', SENT],
            ['lost', address],
          ]),
        ),
      ).toEqual({
        ok: false,
        error,
      });
    }
  });

  it('can share one set of definitions, as a tool’s input needs', () => {
    const { properties, $defs } = given(
      together(
        schemas,
        new Map([
          ['subject', SUBJECT],
          ['sent', SENT],
        ]),
      ),
    );
    const decide = decides({ type: 'object', properties, required: ['subject', 'sent'], $defs });

    expect(Object.keys($defs)).toEqual([AWKWARD]);
    expect(decide({ subject: 'art', sent: [{ code: 'a' }] })).toBe(true);
    expect(decide({ subject: 'art', sent: [{}] })).toBe(false);
    expect(decide({ subject: 'music', sent: [] })).toBe(false);
  });
});

describe('what the writer does not write is refused, with its place in the model', () => {
  const field: Step = { step: 'field', name: 'a' };

  it.each<readonly [string, Shape, readonly [string, readonly Step[]]]>([
    ['an unstated policy', shut({ a: object({}) }), ['unstated', [field]]],
    [
      'an unstated policy in a branch that nothing closes',
      { kind: 'some', of: [STRING, object({})] },
      ['unstated', [{ step: 'branch', index: 1 }]],
    ],
    [
      'an unstated policy in a key of an object that is closed as a whole',
      closed(object({ fields: fields({ a: object({}) }) })),
      ['unstated', [{ step: 'over' }, field]],
    ],
    [
      'an open object',
      object({ rest: { kind: 'every' } }),
      ['every value is accepted', [{ step: 'rest' }]],
    ],
    ['a count of keys', object({ rest: NONE, count: { least: 1n } }), ['count', []]],
    ['a greatest length', array({ after: STRING, length: { most: 1n } }), ['most', []]],
    [
      'a bound no double is',
      {
        kind: 'by-kind',
        kinds: { number: { most: { value: exact(1n, 400n), exclusive: false } } },
      },
      ['no double is this number', []],
    ],
    [
      'an example no double is',
      {
        kind: 'said',
        said: { examples: [{ kind: 'number', value: exact(1n, 400n) }] },
        of: STRING,
      },
      ['no double is this number', [{ step: 'data', path: ['examples', 0] }]],
    ],
    [
      'a direction',
      { kind: 'said', said: { direction: 'read-only' }, of: STRING },
      ['direction', []],
    ],
    [
      'two shapes that say one thing',
      all(STRING, NUMBER),
      ['shapes that state one keyword twice', []],
    ],
    ['a value that is not text', { kind: 'values', values: [constantOf(1)] }, ['number', []]],
    [
      'a target that is not held',
      ref(at(named('absent'))),
      ['the document does not hold the target', []],
    ],
    ['a negation', { kind: 'not', of: STRING }, ['not', []]],
  ])('%s', (_what, shape, [why, steps]) => {
    const result = writeJsonSchemas(document({ shape: [held('it', shape)] }));

    expect(result).toMatchObject({
      ok: false,
      error: [
        {
          kind: 'NOT-YET-BUILT',
          why: { because: why },
          at: { definition: at(named('it')), steps },
        },
      ],
    });
    expect(result.ok ? [] : result.error).toHaveLength(1);
  });

  it('every unstated policy of an object beside a choice that leaves it unstated too', () => {
    const open = all(object({}), { kind: 'one', of: [OPEN_BRANCH('a'), OPEN_BRANCH('b')] });
    const result = writeJsonSchemas(document({ shape: [held('it', open)] }));
    const second: Step = { step: 'branch', index: 1 };

    expect(
      result.ok ? [] : result.error.map(({ why, at: { steps } }) => [why.because, steps]),
    ).toEqual([
      ['unstated', [{ step: 'branch', index: 0 }]],
      ['unstated', [second, { step: 'branch', index: 0 }]],
      ['unstated', [second, second]],
    ]);
  });
});
