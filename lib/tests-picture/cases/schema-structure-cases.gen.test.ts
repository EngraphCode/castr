/**
 * The picture's Zod column for the rows of a schema that decide no value: every such
 * case run through Castr, and the validators it generates read for what the construct
 * states.
 *
 * This test runs Castr in this process, writes the module it generates and loads it, as
 * the generated-code suite does (`tests-generated/*.gen.test.ts`), and takes that suite's
 * name.
 */

import { describe, it, expect } from 'vitest';

import { loadDefinition } from '../rows/definitions.js';
import { pictureRows } from '../rows/picture-rows.js';

import { needsZodStructureCase, structureCoverageOf } from './coverage.js';
import { recordedCells } from './right/expectations.js';
import { JUDGED_GENERATORS } from './right/judged-generators.js';
import { rowsWith, runStructureCases } from './run-schema-cases.js';
import { SCHEMA_STRUCTURE_CASES } from './schema-structure-cases.js';

describe('the cases for the rows of a schema that decide no value', () => {
  it('has exactly one case for every row the Zod output is to carry as structure', () => {
    const { rows } = pictureRows(loadDefinition);

    expect(structureCoverageOf(rows, SCHEMA_STRUCTURE_CASES, needsZodStructureCase)).toEqual({
      uncased: [],
      strays: [],
      repeated: [],
    });
  });
});

describe.each(JUDGED_GENERATORS)(
  '$name, on the rows of a schema that decide no value',
  ({ generator, record }) => {
    it('holds what the construct states as recorded', async () => {
      const cells = await runStructureCases(SCHEMA_STRUCTURE_CASES, 'Zod validators', generator);
      const missing = rowsWith(cells, 'missing').map((rowId) => cells.get(rowId)?.detail);

      // A case that did not run has no cell, which would read as a missing one.
      expect(cells.size).toBe(SCHEMA_STRUCTURE_CASES.length);
      expect(recordedCells(cells)).toEqual(record.cells['Zod validators hold']);
      expect([...new Set(missing)]).toEqual(record.missingBecause['Zod validators']);
    }, 120_000);
  },
);
