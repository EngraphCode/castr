#!/usr/bin/env node

/**
 * Standalone validator that fails when a pinned corpus document no longer matches its pin
 * record. The specification defines a corpus as documents copied into Castr's fixtures and
 * pinned by SHA-256 (docs/SPECIFICATION.md, Definitions: Corpus), and
 * `lib/tests-transforms/__fixtures__/corpus/provenance.json` is that record. The example-input
 * library beside it holds one directory for each source, each with a record of the same shape;
 * it is not a corpus. This gate recomputes each document's byte count and SHA-256 from the
 * committed bytes, checks an OpenAPI document's own `openapi` field against the record, checks
 * that each document's licence section and attribution entry exist, and fails on a file in a
 * pinned directory that is not pinned, whatever its kind, a pinned document that is not there,
 * and a pinned name that is a symbolic link or a directory rather than the bytes at its path.
 *
 * It lives here, with the other repository validators, rather than in the product test suite:
 * it proves nothing about Castr's behaviour, it proves that the fixtures are the bytes their
 * record names (`.agent/directives/testing-strategy.md`, "Prove behaviour, never config or
 * content"; `.agent/rules/validators-must-recompute-not-just-record.md`).
 *
 * Wired into root `repo-validators:check`.
 *
 * @packageDocumentation
 */

import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { isErrnoCode } from '../../core/errno.js';
import { resolveRepoRoot } from '../../core/repo-root.js';
import { writeErrorLine, writeLine } from '../../core/terminal-output.js';

import {
  parseProvenanceRecord,
  PROVENANCE_FILE,
  type ParsedProvenance,
} from './provenance-record.js';
import {
  checkCorpusListing,
  checkNotices,
  checkPinnedDocument,
  CORPUS_DIRECTORY,
  CORPUS_README,
  headingsOf,
  LIBRARY_DIRECTORY,
  resolveCorpusOutcome,
  type CheckedDirectory,
  type DocumentOnDisk,
} from './validate-corpus-provenance-helpers.js';

const repoRoot = resolveRepoRoot(import.meta.url);

/**
 * What is at a path inside a pinned directory. `lstat` does not follow a symbolic link, so a
 * link is reported as what it is rather than read through to its target.
 */
function readDocument(directory: string, file: string): DocumentOnDisk {
  const documentPath = path.join(repoRoot, directory, file);
  try {
    if (!lstatSync(documentPath).isFile()) {
      return { kind: 'not-a-regular-file' };
    }
  } catch (error) {
    if (isErrnoCode(error, 'ENOENT')) {
      return { kind: 'missing' };
    }
    throw error;
  }
  return { kind: 'file', bytes: readFileSync(documentPath) };
}

function readRecord(directory: string): ParsedProvenance {
  if (!lstatSync(path.join(repoRoot, directory)).isDirectory()) {
    return {
      ok: false,
      error: 'the path that should hold it is a file or a link, not a directory',
    };
  }
  const record = readDocument(directory, PROVENANCE_FILE);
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
function listEntries(directory: string, below = ''): readonly string[] {
  return readdirSync(path.join(repoRoot, directory, below), { withFileTypes: true }).flatMap(
    (entry) => {
      const entryPath = path.posix.join(below, entry.name);
      return entry.isDirectory() ? listEntries(directory, entryPath) : [entryPath];
    },
  );
}

const headings = {
  notices: headingsOf(readFileSync(path.join(repoRoot, 'docs/THIRD_PARTY_NOTICES.md'), 'utf8')),
  attribution: headingsOf(readFileSync(path.join(repoRoot, 'ATTRIBUTION.md'), 'utf8')),
};

function checkDirectory(directory: string): CheckedDirectory {
  const parsed = readRecord(directory);
  if (!parsed.ok) {
    return { directory, parsed, violations: [] };
  }
  return {
    directory,
    parsed,
    violations: [
      ...checkCorpusListing(parsed.record, listEntries(directory)),
      ...parsed.record.documents.flatMap((document) =>
        checkPinnedDocument(document, readDocument(directory, document.file)),
      ),
      ...checkNotices(parsed.record, headings),
    ],
  };
}

/** The library's sources: every entry of its directory but the README, each of which must hold a record. */
function librarySources(): readonly string[] {
  const library = path.join(repoRoot, LIBRARY_DIRECTORY);
  return existsSync(library)
    ? readdirSync(library)
        .filter((entry) => entry !== CORPUS_README)
        .map((entry) => path.posix.join(LIBRARY_DIRECTORY, entry))
    : [];
}

const outcome = resolveCorpusOutcome(
  checkDirectory(CORPUS_DIRECTORY),
  librarySources().map((directory) => checkDirectory(directory)),
);
outcome.stdout.forEach((line) => writeLine(line));
outcome.stderr.forEach((line) => writeErrorLine(line));
process.exit(outcome.exitCode);
