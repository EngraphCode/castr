/**
 * The picture's TypeScript column for the rows whose construct decides no value: every
 * such case run through Castr, and the types it exports read for what the construct
 * states.
 *
 * This test runs Castr in this process and has the TypeScript compiler read the module it
 * generates, as the generated-code suite does (`tests-generated/*.gen.test.ts`), and
 * takes that suite's name.
 */

import { describe, it, expect } from 'vitest';

import { loadDefinition } from '../rows/definitions.js';
import { pictureRows } from '../rows/picture-rows.js';

import { needsTypeScriptStructureCase, structureCoverageOf } from './coverage.js';
import { recordedCells } from './right/expectations.js';
import { JUDGED_GENERATORS } from './right/judged-generators.js';
import { rowsWith, runStructureCases } from './run-schema-cases.js';
import {
  typescriptRowsNoCaseIsolates,
  typescriptStructureCases,
} from './typescript-structure-cases.js';

const { rows } = pictureRows(loadDefinition);
const cases = typescriptStructureCases(rows);
const notIsolated = typescriptRowsNoCaseIsolates(rows);

describe('the cases for the rows the TypeScript output holds as structure', () => {
  it('has exactly one case for every such row but those no case can isolate', () => {
    expect(structureCoverageOf(rows, cases, needsTypeScriptStructureCase)).toEqual({
      uncased: [...notIsolated.keys()],
      strays: [],
      repeated: [],
    });
  });
});

describe.each(JUDGED_GENERATORS)(
  '$name, on the rows the TypeScript output holds as structure',
  ({ generator, record }) => {
    it('holds what the construct states as recorded', async () => {
      const cells = await runStructureCases(cases, 'TypeScript types', generator, notIsolated);
      const missing = rowsWith(cells, 'missing').map((rowId) => cells.get(rowId)?.detail);

      // A case that did not run has no cell, which would read as a missing one.
      expect(cells.size).toBe(cases.length + notIsolated.size);
      expect(recordedCells(cells)).toEqual(record.cells['TypeScript types hold']);
      expect([...new Set(missing)]).toEqual(record.missingBecause['TypeScript types']);
    }, 120_000);
  },
);
