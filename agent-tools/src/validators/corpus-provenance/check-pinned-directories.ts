/**
 * Reads the pinned directories of a repository and checks them: the corpus, each source of the
 * example-input library, JSON Schema's official tests, and the licence files the notices name. Every path is read from the
 * root passed in and with `lstat`, so a symbolic link is seen as a link.
 * `validate-corpus-provenance.ts` runs it on this repository.
 *
 * @packageDocumentation
 */

import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { ValidatorOutcome } from '../../core/validator-outcome.js';

import {
  parseProvenanceRecord,
  PROVENANCE_FILE,
  type ParsedProvenance,
} from './provenance-record.js';
import {
  checkCorpusListing,
  checkLibrarySources,
  checkNotices,
  checkPinnedDocument,
  CORPUS_DIRECTORY,
  CORPUS_README,
  headingsOf,
  LIBRARY_DIRECTORY,
  licenceFilesOf,
  NOTICES_FILE,
  resolveCorpusOutcome,
  TEST_SUITE_DIRECTORY,
  type CheckedDirectory,
  type DocumentOnDisk,
  type PinViolation,
} from './validate-corpus-provenance-helpers.js';

type Headings = Parameters<typeof checkNotices>[1];

/** What is at a path, a link being a link whatever it leads to. */
function kindAt(entryPath: string): 'file' | 'directory' | 'link or other' | 'missing' {
  const stats = lstatSync(entryPath, { throwIfNoEntry: false });
  if (stats === undefined) {
    return 'missing';
  }
  if (stats.isFile()) {
    return 'file';
  }
  return stats.isDirectory() ? 'directory' : 'link or other';
}

function readDocument(documentPath: string): DocumentOnDisk {
  const kind = kindAt(documentPath);
  if (kind === 'missing') {
    return { kind };
  }
  return kind === 'file'
    ? { kind, bytes: readFileSync(documentPath) }
    : { kind: 'not-a-regular-file' };
}

function readRecord(directoryPath: string): ParsedProvenance {
  if (kindAt(directoryPath) !== 'directory') {
    return { ok: false, error: 'the path that should hold it is not a directory' };
  }
  const record = readDocument(path.join(directoryPath, PROVENANCE_FILE));
  if (record.kind === 'missing') {
    return { ok: false, error: 'the file does not exist' };
  }
  if (record.kind === 'not-a-regular-file') {
    return { ok: false, error: 'the path is not a regular file' };
  }
  try {
    return parseProvenanceRecord(new TextDecoder('utf-8', { fatal: true }).decode(record.bytes));
  } catch {
    return { ok: false, error: 'the file is not UTF-8' };
  }
}

/**
 * Every entry under a directory that is not itself a directory, by its path from the top. A
 * symbolic link is listed and never followed, so a link to a directory is reported as an entry
 * that is not pinned rather than read through.
 */
function listEntries(directoryPath: string, below = ''): readonly string[] {
  return readdirSync(path.join(directoryPath, below), { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.posix.join(below, entry.name);
    return entry.isDirectory() ? listEntries(directoryPath, entryPath) : [entryPath];
  });
}

function checkDirectory(root: string, directory: string, headings: Headings): CheckedDirectory {
  const directoryPath = path.join(root, directory);
  const parsed = readRecord(directoryPath);
  if (!parsed.ok) {
    return { directory, parsed, violations: [] };
  }
  return {
    directory,
    parsed,
    violations: [
      ...checkCorpusListing(parsed.record, listEntries(directoryPath)),
      ...parsed.record.documents.flatMap((document) =>
        checkPinnedDocument(document, readDocument(path.join(directoryPath, document.file))),
      ),
      ...checkNotices(parsed.record, headings),
    ],
  };
}

interface FoundLibrary {
  readonly sources: readonly string[];
  readonly violations: readonly PinViolation[];
}

/**
 * The library's sources: every entry of its directory but the README. The directory itself must
 * be one: a link would be read through to documents that are not the ones committed here.
 */
function findLibrary(root: string, expectedSources: readonly string[]): FoundLibrary {
  const libraryPath = path.join(root, LIBRARY_DIRECTORY);
  const kind = kindAt(libraryPath);
  if (kind !== 'directory') {
    const message = kind === 'missing' ? 'the library is missing' : 'is not a directory';
    return { sources: [], violations: [{ file: LIBRARY_DIRECTORY, message }] };
  }
  const sources = readdirSync(libraryPath).filter((entry) => entry !== CORPUS_README);
  return { sources, violations: checkLibrarySources(expectedSources, sources) };
}

function checkLicenceFiles(root: string, notices: string): readonly PinViolation[] {
  return licenceFilesOf(notices)
    .filter((file) => kindAt(path.join(root, file)) !== 'file')
    .map((file) => ({
      file,
      message: `named in ${NOTICES_FILE} but missing, or not a regular file`,
    }));
}

/**
 * Check every pinned directory of the repository at `root`, whose library is expected to hold
 * `expectedSources` and no others.
 */
export function checkPinnedDirectories(
  root: string,
  expectedSources: readonly string[],
): ValidatorOutcome {
  const notices = readFileSync(path.join(root, NOTICES_FILE), 'utf8');
  const headings = {
    notices: headingsOf(notices),
    attribution: headingsOf(readFileSync(path.join(root, 'ATTRIBUTION.md'), 'utf8')),
  };
  const library = findLibrary(root, expectedSources);
  return resolveCorpusOutcome(
    checkDirectory(root, CORPUS_DIRECTORY, headings),
    library.sources.map((source) =>
      checkDirectory(root, path.posix.join(LIBRARY_DIRECTORY, source), headings),
    ),
    checkDirectory(root, TEST_SUITE_DIRECTORY, headings),
    [...library.violations, ...checkLicenceFiles(root, notices)],
  );
}
