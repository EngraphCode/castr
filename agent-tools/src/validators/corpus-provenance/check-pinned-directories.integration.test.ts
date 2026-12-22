import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { checkPinnedDirectories } from './check-pinned-directories.js';
import {
  CORPUS_DIRECTORY,
  LIBRARY_DIRECTORY,
  TEST_SUITE_DIRECTORY,
} from './validate-corpus-provenance-helpers.js';

const SOURCES = ['first', 'second'];
const LICENCE = 'docs/third-party-licences/Project-LICENSE.txt';
const NESTED = '3.1.x/document.json';

describe('checkPinnedDirectories', () => {
  let root: string;

  const at = (...parts: readonly string[]): string => path.join(root, ...parts);
  const inFirst = (...parts: readonly string[]): string => at(LIBRARY_DIRECTORY, 'first', ...parts);

  function write(file: string, text: string): void {
    mkdirSync(path.dirname(at(file)), { recursive: true });
    writeFileSync(at(file), text);
  }

  /** A directory that holds one pinned document and the record that pins it. */
  function writePinned(directory: string, title: string): void {
    const text = JSON.stringify({ openapi: '3.1.0', info: { title } });
    write(`${directory}/${NESTED}`, text);
    const document = {
      file: NESTED,
      kind: 'openapi',
      format: 'json',
      openapi: '3.1.0',
      bytes: Buffer.byteLength(text),
      sha256: createHash('sha256').update(text).digest('hex'),
      source: {
        kind: 'repository',
        repository: 'https://example.test/owner/project',
        commit: '0123456789abcdef0123456789abcdef01234567',
        path: NESTED,
      },
      notice: { section: 'Project', attribution: 'The authors' },
    };
    write(`${directory}/provenance.json`, JSON.stringify({ documents: [document] }));
  }

  /** The whole outcome as text, so that a refusal is read by what it names and why. */
  function refusal(): string {
    const { exitCode, stdout, stderr } = checkPinnedDirectories(root, SOURCES);
    expect(exitCode).not.toBe(0);
    expect(stdout).toStrictEqual([]);
    return stderr.join('\n');
  }

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'pinned-directories-'));
    writePinned(CORPUS_DIRECTORY, 'corpus');
    writePinned(TEST_SUITE_DIRECTORY, 'tests');
    SOURCES.forEach((source) => writePinned(`${LIBRARY_DIRECTORY}/${source}`, source));
    write(`${LIBRARY_DIRECTORY}/README.md`, '# Library\n');
    write(LICENCE, 'The licence.\n');
    write(
      'docs/THIRD_PARTY_NOTICES.md',
      '# Notices\n\n## Project\n\n[MIT](third-party-licences/Project-LICENSE.txt).\n',
    );
    write('ATTRIBUTION.md', '# Attribution\n\n## The authors\n');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('accepts directories that hold what their records pin, at any depth', () => {
    expect(checkPinnedDirectories(root, SOURCES)).toStrictEqual({
      exitCode: 0,
      stdout: [
        '✓ 1 pinned corpus documents match provenance.json',
        '✓ 2 pinned library documents (OpenAPI 3.1.x: 2) and 0 fragments match, from 2 sources: first, second',
        "✓ 1 pinned files of JSON Schema's official tests match",
      ],
      stderr: [],
    });
  });

  it('refuses a file that is not pinned, below the top of a directory', () => {
    writeFileSync(inFirst('3.1.x', 'stray.json'), '{}');

    expect(refusal()).toMatch(/library\/first\/3\.1\.x\/stray\.json: .*not pinned/u);
  });

  it('refuses a pinned document that is not there', () => {
    unlinkSync(inFirst(NESTED));

    expect(refusal()).toMatch(/library\/first\/3\.1\.x\/document\.json: .*missing/u);
  });

  it('refuses a pinned document whose bytes changed', () => {
    writeFileSync(inFirst(NESTED), '{"openapi":"3.1.0","info":{"title":"fIrst"}}');

    expect(refusal()).toMatch(/library\/first\/3\.1\.x\/document\.json: sha256/u);
  });

  it('refuses a link at a pinned name, though it leads to the pinned bytes', () => {
    renameSync(inFirst(NESTED), at('elsewhere.json'));
    symlinkSync(at('elsewhere.json'), inFirst(NESTED));

    expect(refusal()).toMatch(/library\/first\/3\.1\.x\/document\.json: is not a regular file/u);
  });

  it('refuses a link in place of a directory that holds pinned documents', () => {
    renameSync(inFirst('3.1.x'), at('elsewhere'));
    symlinkSync(at('elsewhere'), inFirst('3.1.x'));

    expect(refusal()).toMatch(/library\/first\/3\.1\.x: .*not pinned/u);
  });

  it.each([
    ['link to a source', (): void => symlinkSync(at('elsewhere'), inFirst())],
    ['file', (): void => writeFileSync(inFirst(), '')],
    ['directory with no record', (): void => mkdirSync(inFirst())],
  ])('refuses a %s in place of a source', (_kind, put) => {
    renameSync(inFirst(), at('elsewhere'));
    put();

    expect(refusal()).toMatch(/library\/first\/provenance\.json is not a pin record/u);
  });

  it('refuses a library that lacks a source it is expected to hold', () => {
    rmSync(inFirst(), { recursive: true });

    const refused = refusal();
    expect(refused).toMatch(/library\/first: .*missing/u);
    expect(refused).not.toMatch(/library\/second/u);
  });

  it('refuses a source that is not among those expected, whose loss would pass', () => {
    writePinned(`${LIBRARY_DIRECTORY}/third`, 'third');

    expect(refusal()).toMatch(/library\/third: .*LIBRARY_SOURCES/u);
  });

  it('refuses a library that holds no sources', () => {
    SOURCES.forEach((source) => rmSync(at(LIBRARY_DIRECTORY, source), { recursive: true }));

    expect(refusal()).toMatch(/library\/first: .*missing.*library\/second: .*missing/su);
  });

  it('refuses a repository with no library', () => {
    rmSync(at(LIBRARY_DIRECTORY), { recursive: true });

    expect(refusal()).toMatch(/fixtures__\/library: .*missing/u);
  });

  it('refuses a link in place of the library, though it leads to the whole library', () => {
    renameSync(at(LIBRARY_DIRECTORY), at('elsewhere'));
    symlinkSync(at('elsewhere'), at(LIBRARY_DIRECTORY));

    expect(refusal()).toMatch(/fixtures__\/library: .*not a directory/u);
  });

  it('refuses a repository with no corpus', () => {
    rmSync(at(CORPUS_DIRECTORY), { recursive: true });

    expect(refusal()).toMatch(/corpus\/provenance\.json is not a pin record/u);
  });

  it('refuses a repository without the official tests of JSON Schema', () => {
    rmSync(at(TEST_SUITE_DIRECTORY), { recursive: true });

    expect(refusal()).toMatch(/json-schema-test-suite\/provenance\.json is not a pin record/u);
  });

  it('refuses an official test file whose bytes changed', () => {
    writeFileSync(at(TEST_SUITE_DIRECTORY, NESTED), '{}');

    expect(refusal()).toMatch(/json-schema-test-suite\/3\.1\.x\/document\.json: .*recorded/u);
  });

  it('refuses a licence file that the notices name and that is not there', () => {
    unlinkSync(at(LICENCE));

    expect(refusal()).toMatch(/docs\/third-party-licences\/Project-LICENSE\.txt: .*missing/u);
  });
});
