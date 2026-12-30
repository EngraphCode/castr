/**
 * One operation of Oak's document, from its text to output that is compiled and run. Each
 * of the two proofs (`proof/agree.ts`) is then shown to fail, by breaking what was written.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  SyntaxKind,
  factory,
  isCallExpression,
  isPropertyAccessExpression,
  isPropertySignature,
} from 'typescript';
import type { PropertySignature } from 'typescript';
import { describe, expect, it } from 'vitest';

import {
  MODES,
  broken,
  callInstead,
  compile,
  decide,
  disagreementsIn,
  objections,
  report,
} from './proof/agree.js';
import type { Change } from './proof/agree.js';

const OPERATION = 'getSubjectsGetSubjectKeyStages';
const TEXT = readFileSync(
  join(
    import.meta.dirname,
    '../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
  ),
  'utf8',
);

const optionalMadeRequired: Change = (node) =>
  isCallExpression(node) &&
  isPropertyAccessExpression(node.expression) &&
  node.expression.name.text === 'exactOptional'
    ? node.expression.expression
    : undefined;

/** A change to each optional property of the written types. */
function optionalProperty(change: (node: PropertySignature) => ReturnType<Change>): Change {
  return (node) =>
    isPropertySignature(node) && node.questionToken !== undefined ? change(node) : undefined;
}

function stringsBecome(kind: SyntaxKind.NumberKeyword | SyntaxKind.AnyKeyword): Change {
  return (node) =>
    node.kind === SyntaxKind.StringKeyword ? factory.createKeywordTypeNode(kind) : undefined;
}

describe(`${OPERATION}, from the document to compiled output`, () => {
  const compiled = compile(TEXT, OPERATION);

  it('decides every sample of 4 responses, 1 parameter and 3 components as Ajv does', async () => {
    const decided = await decide(compiled);

    report(decided);
    expect(decided.map(({ address }) => address.join(' '))).toEqual([
      'components error.BAD_REQUEST',
      'components error.UNAUTHORIZED',
      'components error.NOT_FOUND',
      'operations getSubjectsGetSubjectKeyStages parameters path subject',
      ...['200', '400', '401', '404'].map(
        (status) =>
          `operations getSubjectsGetSubjectKeyStages responses ${status} application/json`,
      ),
    ]);
    expect(disagreementsIn(decided)).toEqual([]);
  });

  it.each([
    ['an object is open', callInstead('strictObject', 'looseObject')],
    ['an object drops unknown keys', callInstead('strictObject', 'object')],
    ['a string is a number', callInstead('string', 'number')],
    ['an optional key is required', optionalMadeRequired],
  ])('is caught by the samples where %s', async (_what, change) => {
    const decided = await decide(compiled, broken(compiled.schemas, change));

    expect(disagreementsIn(decided)).not.toEqual([]);
  });

  describe.each(MODES)('%s', (_mode, exact) => {
    it('has the same types in Zod as in TypeScript', async () => {
      expect(await objections(compiled, exact)).toEqual([]);
    });

    it.each([
      ['a string is a number', stringsBecome(SyntaxKind.NumberKeyword)],
      ['a string is `any`', stringsBecome(SyntaxKind.AnyKeyword)],
      [
        'an optional key is required',
        optionalProperty(({ name, type }) =>
          factory.createPropertySignature(undefined, name, undefined, type),
        ),
      ],
      ['an optional key is dropped', optionalProperty(() => factory.createNotEmittedTypeElement())],
    ])('is caught by the compiler where %s', async (_what, change) => {
      const types = broken(compiled.types, change);

      expect(await objections({ ...compiled, types }, exact)).toEqual([
        expect.stringContaining('components error.BAD_REQUEST'),
      ]);
    });
  });
});
