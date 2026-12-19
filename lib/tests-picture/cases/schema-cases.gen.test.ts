/**
 * The picture's Zod and TypeScript columns for the rows of a schema: every case run
 * through Castr and through the reference validator.
 *
 * This test runs Castr in this process, writes the module it generates and loads it, as
 * the generated-code suite does (`tests-generated/*.gen.test.ts`), and takes that suite's
 * name. It holds each generator's record to exactly what the generator does.
 */

import { describe, it, expect } from 'vitest';

import { loadDefinition } from '../rows/definitions.js';
import { pictureRows } from '../rows/picture-rows.js';

import { coverageOf } from './coverage.js';
import { casesTheirKeywordDoesNotDecide } from './control.js';
import { inertCases } from './inert.js';
import { recordedCells } from './right/expectations.js';
import { JUDGED_GENERATORS } from './right/judged-generators.js';
import { runSchemaCases, runTypeScriptCases } from './run-schema-cases.js';
import { SCHEMA_CASES } from './schema-cases.js';

describe('the cases for the rows of a schema', () => {
  it('has exactly one case for every row whose construct decides a value', () => {
    const { rows } = pictureRows(loadDefinition);

    expect(coverageOf(rows, SCHEMA_CASES)).toEqual({ uncased: [], strays: [], repeated: [] });
  });

  it('gives every case a value its schema accepts and a value it refuses', () => {
    // `true` as a schema accepts every value: no sample can be refused.
    expect(inertCases(SCHEMA_CASES)).toEqual(['text:`true` as a schema']);
  });

  it('gives every case samples that the keyword it names decides', () => {
    // The reference accepts every number for these three formats, so the format decides
    // none of their samples: their cells say nothing about the format itself.
    expect(casesTheirKeywordDoesNotDecide(SCHEMA_CASES)).toEqual([
      'text:format: int64',
      'text:format: float',
      'text:format: double',
    ]);
  });
});

// One test for each output runs the generator once and holds every one of its cells to
// the record.
describe.each(JUDGED_GENERATORS)('$name, on the rows of a schema', ({ generator, record }) => {
  it('generates validators that decide every row as recorded', async () => {
    const cells = await runSchemaCases(SCHEMA_CASES, generator);

    expect(cells.size).toBe(SCHEMA_CASES.length);
    expect(recordedCells(cells)).toEqual(record.cells['Zod validators decide']);
  }, 60_000);

  // The compiler checks every sample against the type generated. Every case has a row
  // with a reading for a type, so every case has a cell.
  it('generates types that decide every row as recorded', async () => {
    const { rows } = pictureRows(loadDefinition);

    const cells = await runTypeScriptCases(SCHEMA_CASES, rows, generator);

    expect(cells.size).toBe(SCHEMA_CASES.length);
    expect(recordedCells(cells)).toEqual(record.cells['TypeScript types decide']);
  }, 60_000);
});
