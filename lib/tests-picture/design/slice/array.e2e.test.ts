/**
 * The array forms, each from a document of its own to output that is compiled and run.
 */

import { isCallExpression, isPropertyAccessExpression } from 'typescript';
import { describe, expect, it } from 'vitest';

import { STRING, array } from '../build.js';
import type { Shape } from '../model.js';

import {
  MODES,
  broken,
  compileSchemas,
  decide,
  disagreementsIn,
  objections,
  report,
} from './proof/agree.js';
import type { Change } from './proof/agree.js';

const TEXTS = { type: 'array', items: { type: 'string' } };

/** Each form, as a source states it and as the model holds it. */
const FORMS: readonly (readonly [string, object, Shape])[] = [
  ['items', TEXTS, array({ after: STRING })],
  ['minItems', { ...TEXTS, minItems: 2 }, array({ after: STRING, length: { least: 2n } })],
  ['minItems of 0', { ...TEXTS, minItems: 0 }, array({ after: STRING, length: { least: 0n } })],
  [
    'minItems within items',
    { type: 'array', items: { ...TEXTS, minItems: 1 } },
    array({ after: array({ after: STRING, length: { least: 1n } }) }),
  ],
];

const SCHEMAS = Object.fromEntries(FORMS.map(([name, schema]) => [name, schema]));

const boundDropped: Change = (node) =>
  isCallExpression(node) &&
  isPropertyAccessExpression(node.expression) &&
  node.expression.name.text === 'min'
    ? node.expression.expression
    : undefined;

describe('the array forms', () => {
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

  it('is caught by the samples where the bound is dropped', async () => {
    const compiled = compileSchemas({ bounded: { ...TEXTS, minItems: 2 } });
    const decided = await decide(compiled, broken(compiled.schemas, boundDropped));

    expect(disagreementsIn(decided)).not.toEqual([]);
  });

  it.each(MODES)('has the same types in Zod as in TypeScript, %s', async (_mode, exact) => {
    expect(await objections(compileSchemas(SCHEMAS), exact)).toEqual([]);
  });
});

describe('what the array family refuses', () => {
  it.each([
    ['a bound that is not whole', { ...TEXTS, minItems: 1.5 }, 'NOT-READ', 'minItems'],
    ['a bound below zero', { ...TEXTS, minItems: -1 }, 'NOT-READ', 'minItems'],
    ['a bound that is no number', { ...TEXTS, minItems: '1' }, 'NOT-READ', 'minItems'],
    ['a bound no array can reach', { ...TEXTS, minItems: 1e300 }, 'NOT-YET-BUILT', 'minItems'],
    ['a greatest count', { ...TEXTS, maxItems: 1 }, 'NOT-YET-BUILT', 'maxItems'],
    ['distinct items', { ...TEXTS, uniqueItems: true }, 'NOT-YET-BUILT', 'uniqueItems'],
  ])('%s', (_what, schema, kind, keyword) => {
    expect(() => compileSchemas({ it: schema })).toThrow(
      expect.objectContaining({
        cause: [
          expect.objectContaining({
            kind,
            place: expect.objectContaining({ steps: ['components', 'schemas', 'it', keyword] }),
          }),
        ],
      }),
    );
  });
});
