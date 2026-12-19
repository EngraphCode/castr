/**
 * The picture's endpoint-definition column for the rows of a document outside a schema:
 * every structure case run through Castr.
 *
 * This test runs Castr in this process, writes the module it generates and loads it, as
 * the generated-code suite does (`tests-generated/*.gen.test.ts`), and takes that suite's
 * name.
 */

import { describe, it, expect } from 'vitest';

import { loadDefinition } from '../rows/definitions.js';
import { pictureRows } from '../rows/picture-rows.js';

import { structureCoverageOf } from './coverage.js';
import { recordedCells } from './right/expectations.js';
import { JUDGED_GENERATORS } from './right/judged-generators.js';
import { rowsWith, runStructureCases } from './run-schema-cases.js';
import { ROWS_NO_CASE_ISOLATES, STRUCTURE_CASES } from './structure-cases.js';

describe('the cases for the rows of a document outside a schema', () => {
  it('has exactly one case for every row the endpoint definitions are to carry as structure', () => {
    const { rows } = pictureRows(loadDefinition);
    const cased = [
      ...STRUCTURE_CASES,
      ...[...ROWS_NO_CASE_ISOLATES.keys()].map((rowId) => ({ rowId })),
    ];

    expect(structureCoverageOf(rows, cased)).toEqual({ uncased: [], strays: [], repeated: [] });
  });
});

describe.each(JUDGED_GENERATORS)(
  '$name, on the rows of a document outside a schema',
  ({ generator, record }) => {
    it('holds what the construct states as recorded', async () => {
      const cells = await runStructureCases(
        STRUCTURE_CASES,
        'endpoint definitions',
        generator,
        ROWS_NO_CASE_ISOLATES,
      );
      const missing = rowsWith(cells, 'missing').map((rowId) => cells.get(rowId)?.detail);

      // A case that did not run has no cell, which would read as a missing one.
      expect(cells.size).toBe(STRUCTURE_CASES.length + ROWS_NO_CASE_ISOLATES.size);
      expect(recordedCells(cells)).toEqual(record.cells['endpoint definitions hold']);
      expect([...new Set(missing)]).toEqual(record.missingBecause['endpoint definitions']);
    }, 120_000);
  },
);
