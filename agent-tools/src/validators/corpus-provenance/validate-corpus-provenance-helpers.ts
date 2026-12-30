/**
 * Pure helpers for the corpus provenance validator: the per-document recompute, the directory
 * listing check, the notices check and the outcome. No IO here; the shell in
 * `check-pinned-directories.ts` reads the files.
 *
 * @packageDocumentation
 */

import { createHash } from 'node:crypto';
import path from 'node:path';

import { isMap, parseDocument } from 'yaml';
import { z } from 'zod';

import type { ValidatorOutcome } from '../../core/validator-outcome.js';

import {
  PROVENANCE_FILE,
  type ParsedProvenance,
  type PinnedDocument,
  type ProvenanceRecord,
} from './provenance-record.js';

/** Repo-relative directory that holds the pinned corpus documents and their pin record. */
export const CORPUS_DIRECTORY = 'lib/tests-transforms/__fixtures__/corpus';

/** Repo-relative directory that holds one directory, with its own pin record, for each library source. */
export const LIBRARY_DIRECTORY = 'lib/tests-transforms/__fixtures__/library';

/** Repo-relative directory that holds JSON Schema's official tests and their pin record. */
export const TEST_SUITE_DIRECTORY = 'lib/tests-transforms/__fixtures__/json-schema-test-suite';

/**
 * The sources the library holds, each a directory of that name. The one list of them: a source
 * that is lost fails because it is named here, and one that is not named here fails because its
 * loss would not.
 */
export const LIBRARY_SOURCES: readonly string[] = [
  'hey-api',
  'learn-openapis',
  'openapi-typescript',
  'readmeio',
];

/** Repo-relative path of the notices that give each pinned document's licence. */
export const NOTICES_FILE = 'docs/THIRD_PARTY_NOTICES.md';

/** A pinned directory's own README, the one entry beside the record that is not a pinned document. */
export const CORPUS_README = 'README.md';

const jsonHeaderSchema = z.object({ openapi: z.string() });

export interface PinViolation {
  readonly file: string;
  readonly message: string;
}

/**
 * What the shell found at a pinned document's path: the bytes of a regular file, nothing, or
 * something that is not a regular file (a symbolic link or a directory), whose bytes are not
 * the bytes committed at that path.
 */
export type DocumentOnDisk =
  | { readonly kind: 'file'; readonly bytes: Uint8Array }
  | { readonly kind: 'missing' }
  | { readonly kind: 'not-a-regular-file' };

/** The bytes as UTF-8 text, or nothing when they are not UTF-8: a JSON document is UTF-8 text. */
function decodeUtf8(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** The version an OpenAPI document states in its own `openapi` field, or nothing when it states none. */
function statedVersion(text: string, format: PinnedDocument['format']): string | undefined {
  if (format === 'yaml') {
    const document = parseDocument(text);
    const stated =
      document.errors.length === 0 && isMap(document.contents)
        ? document.contents.get('openapi')
        : undefined;
    return typeof stated === 'string' ? stated : undefined;
  }
  try {
    return jsonHeaderSchema.safeParse(JSON.parse(text)).data?.openapi;
  } catch {
    return undefined;
  }
}

/**
 * Check one pinned document against its record. A missing path, or one that is not a regular
 * file, is reported alone. Otherwise the byte count is checked first and reported alone, then
 * the hash, also alone; an OpenAPI document's `openapi` field is compared only once the bytes
 * match, so a rewrite is reported as the pin mismatch it is, never as a parse failure. A
 * fragment or a file of tests has no field to compare: its bytes are all that is checked. Every recorded document
 * goes through here, so whether a pin is recomputed never depends on the shell.
 */
export function checkPinnedDocument(
  document: PinnedDocument,
  onDisk: DocumentOnDisk,
): readonly PinViolation[] {
  if (onDisk.kind === 'missing') {
    return [
      {
        file: document.file,
        message: `pinned in ${PROVENANCE_FILE} but missing from the directory`,
      },
    ];
  }

  if (onDisk.kind === 'not-a-regular-file') {
    return [
      {
        file: document.file,
        message:
          'is not a regular file: a pinned document is the bytes committed at its path, never a link or a directory',
      },
    ];
  }

  const { bytes } = onDisk;
  if (bytes.byteLength !== document.bytes) {
    return [
      {
        file: document.file,
        message: `${bytes.byteLength} bytes on disk, ${document.bytes} recorded`,
      },
    ];
  }

  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== document.sha256) {
    return [
      { file: document.file, message: `sha256 ${digest} on disk, ${document.sha256} recorded` },
    ];
  }

  if (document.kind !== 'openapi') {
    return [];
  }

  const text = decodeUtf8(bytes);
  const stated = text === undefined ? undefined : statedVersion(text, document.format);
  if (stated === undefined) {
    return [
      {
        file: document.file,
        message: 'the bytes are not an OpenAPI document with an openapi field',
      },
    ];
  }
  return stated === document.openapi
    ? []
    : [
        {
          file: document.file,
          message: `openapi is ${stated} in the document, ${document.openapi} recorded`,
        },
      ];
}

/**
 * Every entry in a pinned directory, at any depth, must be pinned, whatever its extension,
 * apart from the record and the README at its top. Takes the raw listing so the selection is proved here, never in the
 * shell. A recorded document that is absent is `checkPinnedDocument`'s to report, once.
 */
export function checkCorpusListing(
  record: ProvenanceRecord,
  directoryListing: readonly string[],
): readonly PinViolation[] {
  const recorded = new Set(record.documents.map((document) => document.file));
  return directoryListing
    .filter((entry) => entry !== PROVENANCE_FILE && entry !== CORPUS_README)
    .filter((file) => !recorded.has(file))
    .map((file) => ({
      file,
      message: `in the directory but not pinned in ${PROVENANCE_FILE}`,
    }));
}

/** The sources in the library must be the ones it is expected to hold: none lost, none unnamed. */
export function checkLibrarySources(
  expected: readonly string[],
  found: readonly string[],
): readonly PinViolation[] {
  return [
    ...expected
      .filter((source) => !found.includes(source))
      .map((source) => ({
        file: `${LIBRARY_DIRECTORY}/${source}`,
        message: 'named in LIBRARY_SOURCES but missing from the library',
      })),
    ...found
      .filter((source) => !expected.includes(source))
      .map((source) => ({
        file: `${LIBRARY_DIRECTORY}/${source}`,
        message: 'in the library but not named in LIBRARY_SOURCES, so its loss would pass',
      })),
  ];
}

/** The licence files the notices link to, each once, by their path from the repository's root. */
export function licenceFilesOf(notices: string): readonly string[] {
  const links = notices.matchAll(/\]\((third-party-licences\/[^)#\s]+)\)/gu);
  return [...new Set([...links].map((link) => `${path.posix.dirname(NOTICES_FILE)}/${link[1]}`))];
}

/** The headings of a Markdown file, by their text, at any level. */
export function headingsOf(markdown: string): ReadonlySet<string> {
  return new Set([...markdown.matchAll(/^#{1,6} (.+)$/gmu)].map((match) => match[1] ?? ''));
}

/**
 * Each document's licence section and attribution entry must exist: a pinned document whose
 * notice leads nowhere is redistributed without its terms.
 */
export function checkNotices(
  record: ProvenanceRecord,
  headings: {
    readonly notices: ReadonlySet<string>;
    readonly attribution: ReadonlySet<string>;
  },
): readonly PinViolation[] {
  return record.documents.flatMap(({ file, notice }) => [
    ...(headings.notices.has(notice.section)
      ? []
      : [{ file, message: `no section "${notice.section}" in the third-party notices` }]),
    ...(headings.attribution.has(notice.attribution)
      ? []
      : [{ file, message: `no entry "${notice.attribution}" in the attribution file` }]),
  ]);
}

/** One pinned directory, with what was read from its record and what was found wrong in it. */
export interface CheckedDirectory {
  readonly directory: string;
  readonly parsed: ParsedProvenance;
  readonly violations: readonly PinViolation[];
}

function documentsOf(directories: readonly CheckedDirectory[]): readonly PinnedDocument[] {
  return directories.flatMap(({ parsed }) => (parsed.ok ? parsed.record.documents : []));
}

/** `3.0` and `3.0.3` are both of the minor version `3.0.x`. */
function minorOf(version: string): string {
  const [major, minor] = version.split('.');
  return `${major}.${minor}.x`;
}

/** How wide the library is: its documents by the minor version each states, and its sources. */
function librarySummary(library: readonly CheckedDirectory[]): string {
  const documents = documentsOf(library);
  const minors = documents.flatMap((document) =>
    document.kind === 'openapi' ? [minorOf(document.openapi)] : [],
  );
  const counts = [...new Set(minors)]
    .toSorted((a, b) => a.localeCompare(b))
    .map((minor) => `${minor}: ${minors.filter((each) => each === minor).length}`);
  const sources = library.map(({ directory }) => path.posix.basename(directory));
  return (
    `✓ ${minors.length} pinned library documents (OpenAPI ${counts.join(', ')}) and ` +
    `${documents.length - minors.length} fragments match, from ${sources.length} sources: ${sources.join(', ')}`
  );
}

/**
 * Resolve the exit code and output lines. Pure: the runtime prints and exits. Exit 0: every
 * pin matches. Exit 1: at least one pin violation. Exit 2: a record cannot be parsed.
 * `beyond` holds what was found wrong outside any one directory, by path from the root.
 */
export function resolveCorpusOutcome(
  corpus: CheckedDirectory,
  library: readonly CheckedDirectory[],
  testSuite: CheckedDirectory,
  beyond: readonly PinViolation[],
): ValidatorOutcome {
  const directories = [corpus, ...library, testSuite];
  const unreadable = directories.flatMap(({ directory, parsed }) =>
    parsed.ok
      ? []
      : [
          `validate-corpus-provenance: ${directory}/${PROVENANCE_FILE} is not a pin record: ${parsed.error}`,
        ],
  );
  if (unreadable.length > 0) {
    return { exitCode: 2, stdout: [], stderr: unreadable };
  }

  const violations = [
    ...directories.flatMap(({ directory, violations: found }) =>
      found.map(({ file, message }) => `  ${directory}/${file}: ${message}`),
    ),
    ...beyond.map(({ file, message }) => `  ${file}: ${message}`),
  ];
  if (violations.length > 0) {
    return {
      exitCode: 1,
      stdout: [],
      stderr: [
        `✖ ${violations.length} corpus pin violation(s):`,
        ...violations,
        '',
        'A pinned document is the bytes its record names. A changed document is a new pin: ' +
          `add it as a new file with a new ${PROVENANCE_FILE} entry, never edit a pinned file in place. ` +
          `See ${CORPUS_DIRECTORY}/README.md.`,
      ],
    };
  }

  return {
    exitCode: 0,
    stdout: [
      `✓ ${documentsOf([corpus]).length} pinned corpus documents match ${PROVENANCE_FILE}`,
      librarySummary(library),
      `✓ ${documentsOf([testSuite]).length} pinned files of JSON Schema's official tests match`,
    ],
    stderr: [],
  };
}
