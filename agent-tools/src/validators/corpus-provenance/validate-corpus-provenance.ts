#!/usr/bin/env node

/**
 * Standalone validator that fails when a pinned corpus document no longer matches its pin
 * record. The specification defines a corpus as documents copied into Castr's fixtures and
 * pinned by SHA-256 (docs/SPECIFICATION.md, Definitions: Corpus), and
 * `lib/tests-transforms/__fixtures__/corpus/provenance.json` is that record. The example-input
 * library beside it holds one directory for each source, each with a record of the same shape;
 * it is not a corpus. Beside them, `json-schema-test-suite/` holds JSON Schema's official tests,
 * pinned the same way. This gate recomputes each document's byte count and SHA-256 from the
 * committed bytes, checks an OpenAPI document's own `openapi` field against the record, checks
 * that each document's licence section and attribution entry exist, and each licence file the
 * notices link to, and fails on a file in a pinned directory that is not pinned, whatever its
 * kind, a pinned document or a library source that is not there, and a link in place of any of
 * them. `check-pinned-directories.ts` reads the files; this command runs it here and exits.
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

import { resolveRepoRoot } from '../../core/repo-root.js';
import { writeErrorLine, writeLine } from '../../core/terminal-output.js';

import { checkPinnedDirectories } from './check-pinned-directories.js';
import { LIBRARY_SOURCES } from './validate-corpus-provenance-helpers.js';

const outcome = checkPinnedDirectories(resolveRepoRoot(import.meta.url), LIBRARY_SOURCES);
outcome.stdout.forEach((line) => writeLine(line));
outcome.stderr.forEach((line) => writeErrorLine(line));
process.exit(outcome.exitCode);
