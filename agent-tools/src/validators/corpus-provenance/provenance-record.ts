/**
 * The pin record: which documents a directory holds, where each came from, and the bytes
 * each one is. One record stands for one directory: the corpus, one source of the library, or
 * the official tests of JSON Schema.
 * Pure: `check-pinned-directories.ts` reads the files.
 *
 * @packageDocumentation
 */

import { z } from 'zod';

import { sha256HexSchema } from '../../core/sha256-hex.js';

/** The pin record's file name inside each pinned directory. */
export const PROVENANCE_FILE = 'provenance.json';

/**
 * A relative path that can only lead down. Every segment starts with a letter, a digit or an
 * underscore, which leaves out `.`, `..` and hidden names; the characters allowed leave out
 * backslashes, colons and empty segments, so no platform reads the path as absolute.
 */
const downwardPathSchema = z
  .string()
  .regex(/^[A-Za-z0-9_][A-Za-z0-9._-]*(?:\/[A-Za-z0-9_][A-Za-z0-9._-]*)*$/u, {
    message: 'not a relative path of plain names',
  });

/**
 * A document fetched from the URL that serves it: its pin is the URL, the fetch time and the
 * hash.
 */
const servedSourceSchema = z.strictObject({
  kind: z.literal('served'),
  url: z.httpUrl(),
  fetchedAt: z.iso.datetime(),
});

/** A document copied from a repository: its pin is the whole commit hash, the path and the hash. */
const repositorySourceSchema = z.strictObject({
  kind: z.literal('repository'),
  repository: z.httpUrl(),
  commit: z.string().regex(/^[0-9a-f]{40}$/u, { message: 'not a whole commit hash' }),
  path: downwardPathSchema,
});

const pinnedFields = {
  /** Where the document is, from the directory that holds the record. */
  file: downwardPathSchema,
  format: z.enum(['json', 'yaml']),
  bytes: z.int().positive(),
  sha256: sha256HexSchema,
  source: z.discriminatedUnion('kind', [servedSourceSchema, repositorySourceSchema]),
  /** The headings under which the licence and the authors are given. */
  notice: z.strictObject({ section: z.string().min(1), attribution: z.string().min(1) }),
};

const pinnedDocumentSchema = z.discriminatedUnion('kind', [
  /** A whole OpenAPI document, which states the version it is written in. */
  z.strictObject({ kind: z.literal('openapi'), openapi: z.string().min(1), ...pinnedFields }),
  /** A file that a pinned document refers to and that is not a document itself. */
  z.strictObject({ kind: z.literal('fragment'), ...pinnedFields }),
  /** A file of tests that another project publishes, each with the answer it expects. */
  z.strictObject({ kind: z.literal('tests'), ...pinnedFields }),
]);

function addDuplicateIssues(
  documents: readonly z.infer<typeof pinnedDocumentSchema>[],
  field: 'file' | 'sha256',
  ctx: z.RefinementCtx,
): void {
  const seen = new Set<string>();
  documents.forEach((document, index) => {
    if (field === 'sha256' && document.kind === 'fragment') {
      return;
    }
    if (seen.has(document[field])) {
      ctx.addIssue({
        code: 'custom',
        message: `${field} ${document[field]} is pinned more than once`,
        path: ['documents', index, field],
      });
    }
    seen.add(document[field]);
  });
}

/**
 * One entry per file, and one per document: the same name or the same document pinned twice is
 * not a record. Two fragments may hold the same bytes, because a document refers to a fragment
 * by its place, so each needs the one beside it.
 */
const provenanceRecordSchema = z
  .strictObject({
    documents: z.array(pinnedDocumentSchema).min(1),
  })
  .superRefine((record, ctx) => {
    addDuplicateIssues(record.documents, 'file', ctx);
    addDuplicateIssues(record.documents, 'sha256', ctx);
  });

export type PinnedDocument = z.infer<typeof pinnedDocumentSchema>;
export type ProvenanceRecord = z.infer<typeof provenanceRecordSchema>;

export type ParsedProvenance =
  | { readonly ok: true; readonly record: ProvenanceRecord }
  | { readonly ok: false; readonly error: string };

/** Parse the pin record's text into a validated record, or say why it is not one. */
export function parseProvenanceRecord(text: string): ParsedProvenance {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return {
      ok: false,
      error: `not JSON: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  const result = provenanceRecordSchema.safeParse(json);
  return result.success
    ? { ok: true, record: result.data }
    : { ok: false, error: z.prettifyError(result.error) };
}
