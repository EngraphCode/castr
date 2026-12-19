/**
 * The scalar forms, each from a document of its own to output that is compiled and run.
 */

import { factory, isNumericLiteral } from 'typescript';
import { describe, expect, it } from 'vitest';

import { exact } from '../exact.js';
import type { Shape } from '../model.js';

import {
  MODES,
  broken,
  callInstead,
  compileSchemas,
  decide,
  disagreementsIn,
  objections,
  report,
  validatorAt,
} from './proof/agree.js';
import type { Change } from './proof/agree.js';
import { judge } from './proof/samples.js';

const HUNDRED = { value: exact(100n), exclusive: false };
const URI = { format: { name: 'uri', asserted: true } } as const;

/** Each form, as a source states it and as the model holds it. */
const FORMS: readonly (readonly [string, object, Shape])[] = [
  ['number', { type: 'number' }, { kind: 'by-kind', kinds: { number: 'any' } }],
  [
    'maximum',
    { type: 'number', maximum: 100 },
    { kind: 'by-kind', kinds: { number: { most: HUNDRED } } },
  ],
  [
    'maximum below zero, with a fraction',
    { type: 'number', maximum: -0.2413793 },
    {
      kind: 'by-kind',
      kinds: { number: { most: { value: exact(-2413793n, -7n), exclusive: false } } },
    },
  ],
  ['boolean', { type: 'boolean' }, { kind: 'by-kind', kinds: { boolean: 'any' } }],
  ['null', { type: 'null' }, { kind: 'by-kind', kinds: { null: 'any' } }],
  [
    'string or null',
    { type: ['string', 'null'] },
    { kind: 'by-kind', kinds: { string: 'any', null: 'any' } },
  ],
  [
    'const',
    { type: 'string', const: 'a' },
    { kind: 'values', values: [{ kind: 'string', value: 'a' }] },
  ],
  [
    'const of string or null',
    { type: ['string', 'null'], const: 'a' },
    { kind: 'values', values: [{ kind: 'string', value: 'a' }] },
  ],
  ['uri', { type: 'string', format: 'uri' }, { kind: 'by-kind', kinds: { string: URI } }],
  [
    'uri or null, in either order',
    { type: ['null', 'string'], format: 'uri' },
    { kind: 'by-kind', kinds: { string: URI, null: 'any' } },
  ],
];

const SCHEMAS = Object.fromEntries(FORMS.map(([name, schema]) => [name, schema]));

const oneMore: Change = (node) =>
  isNumericLiteral(node) ? factory.createNumericLiteral(Number(node.text) + 1) : undefined;

describe('the scalar forms', () => {
  it.each(FORMS)('reads %s into the model', (name, schema, shape) => {
    const { root } = compileSchemas({ [name]: schema });

    expect(root.definitions.shape.map(({ is }) => is)).toEqual([shape]);
  });

  it('decides every sample as Ajv does', async () => {
    const decided = await decide(compileSchemas(SCHEMAS));

    report(decided);
    expect(decided).toHaveLength(FORMS.length);
    expect(disagreementsIn(decided)).toEqual([]);
  });

  it.each([
    ['`z.url()` is `z.string()`', 'uri', callInstead('url', 'string')],
    ['`maximum` is one more', 'maximum', oneMore],
    ['`maximum` is exclusive', 'maximum', callInstead('lte', 'lt')],
    ['a number is a string', 'number', callInstead('number', 'string')],
    ['null is undefined', 'null', callInstead('null', 'undefined')],
  ])('is caught by the samples where %s', async (_what, name, change) => {
    const compiled = compileSchemas({ [name]: SCHEMAS[name] ?? {} });
    const decided = await decide(compiled, broken(compiled.schemas, change));

    expect(disagreementsIn(decided)).not.toEqual([]);
  });

  describe.each(MODES)('%s', (_mode, exactOptional) => {
    it('has the same types in Zod as in TypeScript', async () => {
      expect(await objections(compileSchemas(SCHEMAS), exactOptional)).toEqual([]);
    });

    it('is caught by the compiler where null is undefined', async () => {
      const compiled = compileSchemas({ null: { type: 'null' } });
      const schemas = broken(compiled.schemas, callInstead('null', 'undefined'));

      expect(await objections({ ...compiled, schemas }, exactOptional)).toEqual([
        expect.stringContaining('components null'),
      ]);
    });
  });
});

describe('what the scalar family refuses', () => {
  it.each([
    ['a whole number', { type: 'integer' }, 'type'],
    ['a type listed with another', { type: ['string', 'array'] }, 'type'],
    ['a bound that is not built', { type: 'number', exclusiveMaximum: 1 }, 'exclusiveMaximum'],
    ['a bound on no number', { type: 'string', maximum: 1 }, 'maximum'],
    ['another format', { type: 'string', format: 'date' }, 'format'],
    ['a format of no string', { type: 'number', format: 'uri' }, 'format'],
    ['a constant that is no text', { type: 'number', const: 1 }, 'const'],
    ['a constant beside a list', { type: 'string', const: 'a', enum: ['a'] }, 'enum'],
    ['a constant the type refuses', { type: 'null', const: 'a' }, 'const'],
  ])('%s, as not yet built', (_what, schema, keyword) => {
    expect(refusalOf(schema)).toMatchObject([
      { kind: 'NOT-YET-BUILT', place: { steps: ['components', 'schemas', 'it', keyword] } },
    ]);
  });

  it.each([
    ['a type that is no type', { type: ['string', 'text'] }, ['type', '1']],
    ['a type listed twice', { type: ['null', 'null'] }, ['type']],
    ['no type in the list', { type: [] }, ['type']],
    ['a bound that is no number', { type: 'number', maximum: '1' }, ['maximum']],
  ])('%s, as not read', (_what, schema, steps) => {
    expect(refusalOf(schema)).toMatchObject([
      { kind: 'NOT-READ', place: { steps: ['components', 'schemas', 'it', ...steps] } },
    ]);
  });
});

/** Why a schema was refused. */
function refusalOf(schema: object): unknown {
  try {
    compileSchemas({ it: schema });
  } catch (error) {
    return error instanceof Error ? error.cause : error;
  }
  return undefined;
}

/**
 * A known limit (SPEC-P-8). `z.url()` follows the WHATWG URL Standard and `format: uri` is
 * RFC 3986, so they decide some texts differently, in both directions. The samples of
 * `uri` hold only texts on which they agree. These are some on which they do not, so that a
 * change in either is seen.
 */
describe('the known limit of `uri`', () => {
  it.each([
    ['a space', 'https://example.org/a b', false, true],
    ['a letter outside ASCII', 'https://example.org/\u00e9', false, true],
    ['braces', 'https://example.org/{id}', false, true],
    ['a broken escape', 'https://example.org/%zz', false, true],
    ['no host', 'http://', true, false],
    ['a port too great', 'http://example.org:99999/', true, false],
  ])('%s', async (_what, text, byAjv, byZod) => {
    const schema = { type: 'string', format: 'uri' };
    const validator = await validatorAt(compileSchemas({ uri: schema }), 'components', 'uri');

    expect([judge(schema, {}).accepts(text), validator.safeParse(text).success]).toEqual([
      byAjv,
      byZod,
    ]);
  });
});
