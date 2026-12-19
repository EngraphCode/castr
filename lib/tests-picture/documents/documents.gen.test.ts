/**
 * What Castr makes of each whole document today: Oak's, and the examples in the
 * repository.
 *
 * This test runs Castr in this process on files in the repository, writes the modules it
 * generates and loads them, as the generated-code suite does
 * (`tests-generated/*.gen.test.ts`), and takes that suite's name.
 */

import { describe, it, expect } from 'vitest';

import { JUDGED_GENERATORS } from '../cases/right/judged-generators.js';
import { runSchemaCases, runStructureCases } from '../cases/run-schema-cases.js';
import { SCHEMA_CASES } from '../cases/schema-cases.js';
import { SCHEMA_STRUCTURE_CASES } from '../cases/schema-structure-cases.js';
import { loadDefinition } from '../rows/definitions.js';
import { pictureRows } from '../rows/picture-rows.js';

import { DOCUMENTS } from './documents.js';
import { rowsUsedBy } from './rows-used.js';
import { readDocument, runDocuments, type DocumentLine } from './run-documents.js';
import { stops, usageOf } from './usage.js';

function outcomes(line: DocumentLine): string {
  return [line.zod, line.typescript, line.endpoints].map((found) => found.outcome).join(', ');
}

describe.each(JUDGED_GENERATORS)('$name, on the whole documents', ({ generator, record }) => {
  it('converts in every output all but the documents recorded', async () => {
    const lines = await runDocuments(DOCUMENTS, generator);
    const notConverted = lines
      .map((line) => [line.name, outcomes(line)] as const)
      .filter(([, outcome]) => outcome !== 'converted, converted, converted');

    expect(lines).toHaveLength(DOCUMENTS.length);
    expect(Object.fromEntries(notConverted)).toEqual(record.documents.notConverted);
    expect(lines.map((line) => line.openapi)).not.toContain('not stated');
  }, 120_000);

  // Oak's document is the corpus the specification names. Converted is not right: the
  // picture counts the rows it uses that are not right.
  it("is stopped, on Oak's document, by the rows recorded", async () => {
    const { rows } = pictureRows(loadDefinition);
    const [oak] = DOCUMENTS;
    if (oak === undefined) {
      throw new Error('no document');
    }
    const zod = new Map([
      ...(await runSchemaCases(SCHEMA_CASES, generator)),
      ...(await runStructureCases(SCHEMA_STRUCTURE_CASES, 'Zod validators', generator)),
    ]);
    const { used } = rowsUsedBy(readDocument(oak), new Set(rows.map((row) => row.id)));
    const usage = usageOf(used, rows, { zod, typescript: new Map(), endpoints: new Map() });

    expect(oak.name).toBe("Oak's curriculum API, v1 (1.1.1)");
    expect(stops(usage).map((usedRow) => usedRow.row.id)).toEqual(record.documents.rowsThatStopOak);
  }, 120_000);
});
