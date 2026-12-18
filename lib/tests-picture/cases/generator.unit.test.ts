/**
 * The generator the picture runs is an argument: these stand-ins take the place of Castr,
 * so a cell can only have come from the generator that was given.
 */

import { describe, it, expect } from 'vitest';

import { DOCUMENTS } from '../documents/documents.js';
import { runDocuments } from '../documents/run-documents.js';
import { loadDefinition } from '../rows/definitions.js';
import { pictureRows } from '../rows/picture-rows.js';

import type { Generator } from './generator.js';
import { runSchemaCases, runStructureCases, runTypeScriptCases } from './run-schema-cases.js';
import type { SchemaCase } from './schema-case.js';
import { SCHEMA_CASES } from './schema-cases.js';
import { SCHEMA_STRUCTURE_CASES } from './schema-structure-cases.js';
import { STRUCTURE_CASES } from './structure-cases.js';
import type { Cell } from './verdict.js';

const maxLength: SchemaCase = {
  rowId: 'keyword:maxLength',
  schema: { type: 'string', maxLength: 2 },
  samples: ['ab', 'abc'],
};

const emitsNothing: Generator = () => Promise.resolve(undefined);

/** The verdicts a run gave, each once. A run of no cells gives none, and so fails. */
function verdictsOf(cells: ReadonlyMap<string, Cell>): readonly string[] {
  return [...new Set([...cells.values()].map((cell) => cell.verdict))];
}

describe('a generator that emits nothing', () => {
  it('makes every cell of a deciding case missing, unless the reference cannot judge it', async () => {
    const { rows } = pictureRows(loadDefinition);
    const zod = await runSchemaCases(SCHEMA_CASES, emitsNothing);
    const typescript = await runTypeScriptCases(SCHEMA_CASES, rows, emitsNothing);
    const judged = (cells: ReadonlyMap<string, Cell>): ReadonlyMap<string, Cell> =>
      new Map([...cells].filter(([, cell]) => cell.verdict !== 'not judged'));

    expect(verdictsOf(judged(zod))).toEqual(['missing']);
    expect(verdictsOf(judged(typescript))).toEqual(['missing']);
  }, 60_000);

  it('makes every cell of a structure case missing, in each output', async () => {
    const none = new Map<string, string>();
    const validators = await runStructureCases(
      SCHEMA_STRUCTURE_CASES,
      'Zod validators',
      none,
      emitsNothing,
    );
    const types = await runStructureCases(
      SCHEMA_STRUCTURE_CASES,
      'TypeScript types',
      none,
      emitsNothing,
    );
    const endpoints = await runStructureCases(
      STRUCTURE_CASES,
      'endpoint definitions',
      none,
      emitsNothing,
    );

    expect(verdictsOf(validators)).toEqual(['missing']);
    expect(verdictsOf(types)).toEqual(['missing']);
    expect(verdictsOf(endpoints)).toEqual(['missing']);
  }, 60_000);

  it('leaves a whole document with nothing in any output', async () => {
    const lines = await runDocuments(DOCUMENTS.slice(0, 1), emitsNothing);

    expect(
      lines.flatMap((line) => [line.zod, line.typescript, line.endpoints]).map((c) => c.outcome),
    ).toEqual(['nothing', 'nothing', 'nothing']);
  });
});

describe('a generator that emits a module', () => {
  it('is judged by that module', async () => {
    const writes =
      (validator: string): Generator =>
      () =>
        Promise.resolve(`import { z } from 'zod';\nexport const T = ${validator};\n`);
    const right = await runSchemaCases([maxLength], writes('z.string().max(2)'));
    const wrong = await runSchemaCases([maxLength], writes('z.string()'));

    expect(verdictsOf(right)).toEqual(['right']);
    expect(verdictsOf(wrong)).toEqual(['wrong']);
  });
});

describe('a generator that throws', () => {
  it('has refused the document', async () => {
    const cells = await runSchemaCases([maxLength], () => Promise.reject(new Error('Not read.')));

    expect(cells.get(maxLength.rowId)).toEqual({ verdict: 'refused', detail: 'Not read.' });
  });
});
