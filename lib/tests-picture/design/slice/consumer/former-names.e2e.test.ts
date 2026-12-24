/**
 * The names Oak's former document gave its response schemas, each with the operation
 * of the v1 document that now answers for it.
 *
 * The v1 document states those responses inline and gives them no names, so a consumer
 * that held a name finds its schema by operation, status and media type. The former
 * names are data: they come from the document the Open Curriculum Ecosystem generates
 * from today, where each was the 200 response of exactly one operation. The test reads
 * the v1 document, so it is an end-to-end test.
 */

import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const V1 = new URL(
  '../../../../tests-transforms/__fixtures__/corpus/oak-curriculum-api-v1-1.1.1.json',
  import.meta.url,
);
const NAMES = new URL('./former-names.json', import.meta.url);

/** `mediaType` is null where the answer at that status has no body. */
const FormerName = z.strictObject({
  formerName: z.string(),
  operationId: z.string(),
  method: z.string(),
  path: z.string(),
  status: z.string(),
  mediaType: z.string().nullable(),
});

/** As much of an OpenAPI document as the table is checked against. */
const Operation = z.object({
  operationId: z.string(),
  responses: z.record(
    z.string(),
    z.object({
      content: z.record(z.string(), z.object({ schema: z.looseObject({}) })).optional(),
    }),
  ),
});
const Document = z.object({
  paths: z.record(z.string(), z.record(z.string(), Operation)),
});

type Row = z.infer<typeof FormerName>;

async function readJson(file: URL): Promise<unknown> {
  return JSON.parse(await readFile(file, 'utf8'));
}

const rows = z.array(FormerName).parse(await readJson(NAMES));
const { paths } = Document.parse(await readJson(V1));

function operationOf(row: Row): z.infer<typeof Operation> | undefined {
  return paths[row.path]?.[row.method];
}

function bodyOf(row: Row): object | undefined {
  const content = operationOf(row)?.responses[row.status]?.content;
  return row.mediaType === null ? undefined : content?.[row.mediaType]?.schema;
}

describe('the former response names', () => {
  it('are thirty, each given once and each to its own operation', () => {
    expect(rows).toHaveLength(30);
    expect(new Set(rows.map((row) => row.formerName)).size).toBe(30);
    expect(new Set(rows.map((row) => row.operationId)).size).toBe(30);
  });

  it.each(rows)('$formerName leads to the v1 operation $operationId', (row) => {
    expect(operationOf(row)?.operationId).toBe(row.operationId);
  });

  it('lead to a response body, but for the one v1 answers with a redirect', () => {
    const withBody = rows.filter((row) => bodyOf(row) !== undefined);
    const without = rows.filter((row) => row.mediaType === null);

    expect(withBody).toHaveLength(29);
    expect(without.map((row) => row.formerName)).toStrictEqual(['LessonAssetResponseSchema']);
  });

  it('record no body only where the v1 operation states none and has no 200', () => {
    for (const row of rows.filter((candidate) => candidate.mediaType === null)) {
      const responses = operationOf(row)?.responses;

      expect(responses?.[row.status]).toStrictEqual({});
      expect(responses).not.toHaveProperty('200');
    }
  });
});
