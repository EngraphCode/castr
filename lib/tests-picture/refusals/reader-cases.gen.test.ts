/**
 * Holds, for each input of the reader's cases, the case of SPEC-FV-1 decided outside
 * Castr; and, for each generator the picture judges, what it does with the input: the
 * verdict and the generator's own words, as its record has them. A cell that changes
 * fails here, so that it is looked at. The words are held because a refusal for another
 * reason reads the same in the verdict.
 */

import { describe, it, expect } from 'vitest';

import { JUDGED_GENERATORS } from '../cases/right/judged-generators.js';

import { caseThatHolds, readerVerdict, READER_CASES, type CaseThatHolds } from './reader-cases.js';
import { runReaderCases } from './run-reader-cases.js';

const DECIDED: readonly (readonly [name: string, decided: CaseThatHolds])[] = [
  ['a 3.1 document with the required fields', 'none'],
  ['a 3.2 document with the required fields', 'none'],
  ['the same 3.1 document written as YAML', 'none'],
  ['JSON that stops before it closes', 1],
  ['YAML with a mapping that does not close', 1],
  ['an OpenAPI 2.0 document', 2],
  ['a `swagger` field beside `openapi: 3.1.0`', 2],
  ['no `openapi` field', 2],
  ['an OpenAPI 3.0.3 document', 2],
  ['`openapi: 4.0.0`', 2],
  ['`openapi: 3.1` written as a YAML number', 2],
  ['`jsonSchemaDialect` naming Draft-07', 3],
  ['`jsonSchemaDialect` naming Draft 2020-12', 'none'],
  ['a component schema whose `$schema` names Draft-07', 3],
  ['a component schema whose `$schema` is a number', 'not decided'],
  ['a 3.2 document whose `jsonSchemaDialect` names the 3.1 dialect', 3],
  ['a 3.1 document whose `jsonSchemaDialect` names the 3.1 dialect at a revision', 'none'],
  ['a 3.1 document whose `jsonSchemaDialect` names the 3.1 dialect as `base`', 'none'],
  ['a `jsonSchemaDialect` naming the 3.1 dialect at a date no pinned file names', 'not decided'],
  ['a `jsonSchemaDialect` with a path below the 3.1 dialect', 3],
  ['a `jsonSchemaDialect` that is a number', 4],
  ['`swagger: null` beside `openapi: 3.1.0`', 2],
  ['a list where the document stands', 2],
  ['a 3.1 document that passes the revision 0.8.0 names and fails the latest', 'none'],
  ['a number larger than a JavaScript number holds', 'not decided'],
  ['an OpenAPI 3.0.3 document in YAML that also holds `.inf`', 2],
  ['a 3.1 document in YAML that holds `.inf`', 'not decided'],
  ['a document with no `info`', 4],
  ['a field the root does not have', 4],
];

describe('the cases of SPEC-FV-1, decided outside Castr', () => {
  it('are the case recorded for every input', async () => {
    const decided = await Promise.all(
      READER_CASES.map(async ({ name, text }) => [name, await caseThatHolds(text)]),
    );

    expect(decided).toEqual(DECIDED);
  });
});

describe.each(JUDGED_GENERATORS)('$name, on each input', ({ generator, record }) => {
  it('gives the verdict and the words recorded', async () => {
    const lines = await runReaderCases(READER_CASES, generator);
    const did = lines.map(
      (line) =>
        [
          line.name,
          { verdict: readerVerdict(line.holds, line.did), says: line.did.detail },
        ] as const,
    );

    expect(lines).toHaveLength(READER_CASES.length);
    expect(Object.fromEntries(did)).toEqual(record.reader);
  }, 120_000);
});
