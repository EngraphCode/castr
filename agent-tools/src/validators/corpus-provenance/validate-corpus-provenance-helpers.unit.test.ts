import { describe, expect, it } from 'vitest';

import {
  parseProvenanceRecord,
  type PinnedDocument,
  type ProvenanceRecord,
} from './provenance-record.js';
import {
  checkCorpusListing,
  checkNotices,
  checkPinnedDocument,
  headingsOf,
  licenceFilesOf,
  resolveCorpusOutcome,
  type CheckedDirectory,
  type DocumentOnDisk,
} from './validate-corpus-provenance-helpers.js';

const PINNED_TEXT = '{"openapi":"3.1.0","info":{"title":"Pinned","version":"1.0.0"}}';
const PINNED_SHA256 = '9880f616921054ec7e6f38879ca46537dfe2f433c2343314f1785802818c5159';
const SAME_LENGTH_TEXT = '{"openapi":"3.1.0","info":{"title":"Pinned","version":"1.0.1"}}';
const SAME_LENGTH_SHA256 = '57087e5513030289832b0655546efc8093f16e7db9feb3b4866cdb252981ebdf';
const NOT_AN_OBJECT_TEXT = '["openapi"]';
const NOT_AN_OBJECT_SHA256 = 'b4b8c721b39bad18b770d9a943c6699141ce3c48a9907aabd9e65453831017ef';
/** PINNED_TEXT with one byte of the title replaced by 0xFF, which no UTF-8 sequence contains. */
const INVALID_UTF8_BYTES = new Uint8Array([
  ...new TextEncoder().encode('{"openapi":"3.1.0","info":{"title":"Pinn'),
  0xff,
  ...new TextEncoder().encode('d","version":"1.0.0"}}'),
]);
const INVALID_UTF8_SHA256 = 'ceb8480ca412228e163722b8dcce9ba3578373ee497c78fe5bb52c264e9c4842';

const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text);
const onDisk = (bytes: Uint8Array): DocumentOnDisk => ({ kind: 'file', bytes });

const notice = { section: 'Pinned documents', attribution: 'The publisher' };

const servedDocument: PinnedDocument = {
  file: 'pinned-1.0.0.json',
  kind: 'openapi',
  format: 'json',
  openapi: '3.1.0',
  bytes: 63,
  sha256: PINNED_SHA256,
  source: {
    kind: 'served',
    url: 'https://example.test/swagger.json',
    fetchedAt: '2026-09-25T12:39:20Z',
  },
  notice,
};

const secondDocument: PinnedDocument = {
  file: 'pinned-1.0.1.json',
  kind: 'openapi',
  format: 'json',
  openapi: '3.1.0',
  bytes: 63,
  sha256: SAME_LENGTH_SHA256,
  source: {
    kind: 'served',
    url: 'https://example.test/v0/swagger.json',
    fetchedAt: '2026-09-25T15:31:42Z',
  },
  notice,
};

const record: ProvenanceRecord = { documents: [servedDocument, secondDocument] };

const repositorySource = {
  kind: 'repository',
  repository: 'https://example.test/owner/project',
  commit: '0123456789abcdef0123456789abcdef01234567',
  path: 'test/fixtures/Feature_one.yaml',
} as const;

const YAML_TEXT = 'openapi: "3.0"\ninfo: {}\n';
const yamlDocument: PinnedDocument = {
  file: 'fixtures/Feature_one.yaml',
  kind: 'openapi',
  format: 'yaml',
  openapi: '3.0',
  bytes: 24,
  sha256: '46a22f14647112628254278d01c7c253feb1f0cd3153781e3d3bea2c5630ef77',
  source: repositorySource,
  notice,
};

const FRAGMENT_TEXT = 'Item:\n  type: object\n';
const fragment: PinnedDocument = {
  file: '_fragment.yaml',
  kind: 'fragment',
  format: 'yaml',
  bytes: 21,
  sha256: '4bc2a11ccc094363636ca71a2e0dc98ea0495abd2eb1a4b4973b9e51be444bb4',
  source: { ...repositorySource, path: 'test/fixtures/_fragment.yaml' },
  notice,
};

const libraryRecord: ProvenanceRecord = { documents: [yamlDocument, fragment] };

const tests: PinnedDocument = {
  ...fragment,
  file: 'tests/items.json',
  kind: 'tests',
  format: 'json',
};

describe('parseProvenanceRecord', () => {
  it('accepts a record of served documents', () => {
    const parsed = parseProvenanceRecord(JSON.stringify(record));

    expect(parsed).toStrictEqual({ ok: true, record });
  });

  it('rejects text that is not JSON', () => {
    const parsed = parseProvenanceRecord('{ not json');

    expect(parsed.ok).toBe(false);
  });

  it('rejects a record that carries a key the schema does not know', () => {
    const parsed = parseProvenanceRecord(JSON.stringify({ ...record, note: 'stray' }));

    expect(parsed.ok).toBe(false);
  });

  it('accepts a record of documents and fragments copied from a repository at a commit', () => {
    expect(parseProvenanceRecord(JSON.stringify(libraryRecord))).toStrictEqual({
      ok: true,
      record: libraryRecord,
    });
  });

  it.each([
    '../outside.json',
    'inside/../../outside.json',
    'inside/./same.json',
    '/etc/passwd',
    'C:/outside.json',
    String.raw`..\outside.json`,
    'inside//empty.json',
    'inside/',
    '.hidden.json',
    'inside/.hidden/document.json',
    'nul\u0000.json',
    '',
  ])('rejects the path %j, which could climb out or name something unexpected', (file) => {
    const escaping = { documents: [{ ...servedDocument, file }] };
    const escapingSource = {
      documents: [{ ...yamlDocument, source: { ...repositorySource, path: file } }],
    };

    expect(parseProvenanceRecord(JSON.stringify(escaping)).ok).toBe(false);
    expect(parseProvenanceRecord(JSON.stringify(escapingSource)).ok).toBe(false);
  });

  it.each(['main', '0123456', '0123456789ABCDEF0123456789ABCDEF01234567'])(
    'rejects %s as a commit: a branch or a short hash does not pin bytes',
    (commit) => {
      const unpinned = {
        documents: [{ ...yamlDocument, source: { ...repositorySource, commit } }],
      };

      expect(parseProvenanceRecord(JSON.stringify(unpinned)).ok).toBe(false);
    },
  );

  it('rejects a fragment that claims an OpenAPI version', () => {
    const claiming = { documents: [{ ...fragment, openapi: '3.0' }] };

    expect(parseProvenanceRecord(JSON.stringify(claiming)).ok).toBe(false);
  });

  it('rejects a source URL that is not http or https', () => {
    const local = {
      documents: [
        { ...servedDocument, source: { ...servedDocument.source, url: 'file:///etc/passwd' } },
      ],
    };

    expect(parseProvenanceRecord(JSON.stringify(local)).ok).toBe(false);
  });

  it('rejects a source of a kind the record does not know', () => {
    const copied = {
      documents: [{ ...servedDocument, source: { kind: 'copied', repository: 'https://x.test' } }],
    };

    expect(parseProvenanceRecord(JSON.stringify(copied)).ok).toBe(false);
  });

  it('rejects a record that pins the same file twice', () => {
    const twice = { documents: [servedDocument, { ...secondDocument, file: servedDocument.file }] };

    expect(parseProvenanceRecord(JSON.stringify(twice)).ok).toBe(false);
  });

  it('rejects a record that pins nothing', () => {
    expect(parseProvenanceRecord('{"documents":[]}').ok).toBe(false);
  });

  it('accepts two fragments of the same bytes: each document refers to the one beside it', () => {
    const beside: ProvenanceRecord = {
      documents: [
        { ...fragment, file: '3.0.x/shared.yaml' },
        { ...fragment, file: '3.1.x/shared.yaml' },
      ],
    };

    expect(parseProvenanceRecord(JSON.stringify(beside))).toStrictEqual({
      ok: true,
      record: beside,
    });
  });

  it('rejects a record that pins the same document under two names', () => {
    const sameBytes = {
      documents: [servedDocument, { ...secondDocument, sha256: servedDocument.sha256 }],
    };

    expect(parseProvenanceRecord(JSON.stringify(sameBytes)).ok).toBe(false);
  });
});

describe('checkPinnedDocument', () => {
  it('returns no violation when the bytes, the hash and the header all match the record', () => {
    expect(checkPinnedDocument(servedDocument, onDisk(bytesOf(PINNED_TEXT)))).toStrictEqual([]);
  });

  it('reports the byte count, and only that, when the length differs', () => {
    expect(checkPinnedDocument(servedDocument, onDisk(bytesOf(`${PINNED_TEXT}\n`)))).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/64 bytes.*63/u) },
    ]);
  });

  it('reports the hash, and only that, when the length matches and one byte differs', () => {
    expect(checkPinnedDocument(servedDocument, onDisk(bytesOf(SAME_LENGTH_TEXT)))).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/sha256/iu) },
    ]);
  });

  it('reports the openapi field when it disagrees with the record once the bytes match', () => {
    const wrong: PinnedDocument = { ...servedDocument, openapi: '3.0.0' };

    expect(checkPinnedDocument(wrong, onDisk(bytesOf(PINNED_TEXT)))).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/openapi.*3\.1\.0.*3\.0\.0/u) },
    ]);
  });

  it('reads the openapi field of a YAML document, which needs no title or version', () => {
    const wrong: PinnedDocument = { ...yamlDocument, openapi: '3.1.0' };

    expect(checkPinnedDocument(yamlDocument, onDisk(bytesOf(YAML_TEXT)))).toStrictEqual([]);
    expect(checkPinnedDocument(wrong, onDisk(bytesOf(YAML_TEXT)))).toStrictEqual([
      { file: yamlDocument.file, message: expect.stringMatching(/openapi.*3\.0.*3\.1\.0/u) },
    ]);
  });

  it('checks a fragment by its bytes alone', () => {
    expect(checkPinnedDocument(fragment, onDisk(bytesOf(FRAGMENT_TEXT)))).toStrictEqual([]);
    expect(checkPinnedDocument(fragment, onDisk(bytesOf('Item:\n  type: string\n')))).toStrictEqual(
      [{ file: '_fragment.yaml', message: expect.stringMatching(/sha256/u) }],
    );
  });

  it('checks a file of tests by its bytes alone', () => {
    expect(checkPinnedDocument(tests, onDisk(bytesOf(FRAGMENT_TEXT)))).toStrictEqual([]);
    expect(checkPinnedDocument(tests, onDisk(bytesOf('Item:\n  type: string\n')))).toStrictEqual([
      { file: 'tests/items.json', message: expect.stringMatching(/sha256/u) },
    ]);
  });

  it('reports a pinned document that is not on disk as missing, and checks nothing else', () => {
    expect(checkPinnedDocument(servedDocument, { kind: 'missing' })).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/missing/u) },
    ]);
  });

  it('reports a pinned name that is a link or a directory, not the bytes at its path', () => {
    expect(checkPinnedDocument(servedDocument, { kind: 'not-a-regular-file' })).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/not a regular file/u) },
    ]);
  });

  it('reports pinned bytes that are not UTF-8 even when the hash and length match', () => {
    const pinnedBytes = { ...servedDocument, sha256: INVALID_UTF8_SHA256 };

    expect(checkPinnedDocument(pinnedBytes, onDisk(INVALID_UTF8_BYTES))).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/openapi/iu) },
    ]);
  });

  it('reports a pinned document whose bytes are not an OpenAPI object', () => {
    const notAnObject = { ...servedDocument, bytes: 11, sha256: NOT_AN_OBJECT_SHA256 };

    expect(checkPinnedDocument(notAnObject, onDisk(bytesOf(NOT_AN_OBJECT_TEXT)))).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/openapi/iu) },
    ]);
  });
});

describe('checkCorpusListing', () => {
  it('returns nothing when the directory holds the recorded documents, the record and the README', () => {
    const listing = ['README.md', 'pinned-1.0.1.json', 'pinned-1.0.0.json', 'provenance.json'];

    expect(checkCorpusListing(record, listing)).toStrictEqual([]);
  });

  it('reports a JSON document in the directory that the record does not pin', () => {
    const listing = ['pinned-1.0.0.json', 'pinned-1.0.1.json', 'stray.json'];

    expect(checkCorpusListing(record, listing)).toStrictEqual([
      { file: 'stray.json', message: expect.stringMatching(/not pinned/u) },
    ]);
  });

  it('reports a document of any other kind that the record does not pin', () => {
    const listing = ['pinned-1.0.0.json', 'pinned-1.0.1.json', 'stray.yaml'];

    expect(checkCorpusListing(record, listing)).toStrictEqual([
      { file: 'stray.yaml', message: expect.stringMatching(/not pinned/u) },
    ]);
  });

  it.each(['3.1.x/README.md', '3.1.x/provenance.json'])(
    'reports %s: only the README and the record at the top are exempt',
    (nested) => {
      const listing = ['README.md', 'provenance.json', nested];

      expect(checkCorpusListing(record, listing)).toStrictEqual([
        { file: nested, message: expect.stringMatching(/not pinned/u) },
      ]);
    },
  );

  it('does not report a recorded document that is absent: that is the per-document check, once', () => {
    expect(checkCorpusListing(record, ['pinned-1.0.0.json'])).toStrictEqual([]);
  });
});

describe('checkNotices', () => {
  const notices = headingsOf('# Notices\n\n## Pinned documents\n\ntext ## not one\n');
  const attribution = headingsOf('# Attribution\n\n### The publisher\n');

  it('returns nothing when the section and the attribution entry both exist', () => {
    expect(checkNotices(record, { notices, attribution })).toStrictEqual([]);
  });

  it('reports a section the notices file does not have, for each document that names it', () => {
    const violations = checkNotices(record, { notices: new Set(['not one']), attribution });

    expect(violations).toStrictEqual([
      { file: 'pinned-1.0.0.json', message: expect.stringMatching(/Pinned documents/u) },
      { file: 'pinned-1.0.1.json', message: expect.stringMatching(/Pinned documents/u) },
    ]);
  });

  it('reports an entry the attribution file does not have', () => {
    expect(checkNotices({ documents: [fragment] }, { notices, attribution: new Set() })).toEqual([
      { file: '_fragment.yaml', message: expect.stringMatching(/The publisher/u) },
    ]);
  });
});

describe('licenceFilesOf', () => {
  it('returns each licence file the notices link to once, and no other link', () => {
    const notices =
      '[MIT](third-party-licences/A.txt), [same](third-party-licences/A.txt),\n' +
      '[CC](third-party-licences/B.txt), [source](https://example.test/LICENSE), [x](../X.md)';

    expect(licenceFilesOf(notices)).toStrictEqual([
      'docs/third-party-licences/A.txt',
      'docs/third-party-licences/B.txt',
    ]);
  });
});

describe('resolveCorpusOutcome', () => {
  const corpus: CheckedDirectory = {
    directory: 'fixtures/corpus',
    parsed: { ok: true, record },
    violations: [],
  };
  const library: CheckedDirectory = {
    directory: 'fixtures/library/project',
    parsed: { ok: true, record: libraryRecord },
    violations: [],
  };
  const testSuite: CheckedDirectory = {
    directory: 'fixtures/suite',
    parsed: { ok: true, record: { documents: [tests] } },
    violations: [],
  };

  it('exits 2 and names the record when any one cannot be parsed', () => {
    const outcome = resolveCorpusOutcome(
      corpus,
      [{ ...library, parsed: { ok: false, error: 'Unexpected token' } }],
      testSuite,
      [],
    );

    expect(outcome.exitCode).toBe(2);
    expect(outcome.stdout).toStrictEqual([]);
    expect(outcome.stderr.join('\n')).toMatch(
      /fixtures\/library\/project\/provenance\.json.*Unexpected token/su,
    );
  });

  it('exits 0 and counts the library by kind, version and source', () => {
    const outcome = resolveCorpusOutcome(corpus, [library], testSuite, []);

    expect(outcome.exitCode).toBe(0);
    expect(outcome.stderr).toStrictEqual([]);
    expect(outcome.stdout).toStrictEqual([
      '✓ 2 pinned corpus documents match provenance.json',
      '✓ 1 pinned library documents (OpenAPI 3.0.x: 1) and 1 fragments match, from 1 sources: project',
      "✓ 1 pinned files of JSON Schema's official tests match",
    ]);
  });

  it('counts each minor version, in order, over every source', () => {
    const other = { ...library, directory: 'fixtures/library/other', parsed: corpus.parsed };

    expect(resolveCorpusOutcome(corpus, [library, other], testSuite, []).stdout[1]).toBe(
      '✓ 3 pinned library documents (OpenAPI 3.0.x: 1, 3.1.x: 2) and 1 fragments match, from 2 sources: project, other',
    );
  });

  it('exits 1 and lists every violation by directory and file', () => {
    const outcome = resolveCorpusOutcome(
      { ...corpus, violations: [{ file: 'pinned-1.0.0.json', message: 'sha256 differs' }] },
      [{ ...library, violations: [{ file: 'stray.json', message: 'not pinned' }] }],
      { ...testSuite, violations: [{ file: 'tests/items.json', message: 'is missing' }] },
      [{ file: 'docs/LICENCE.txt', message: 'is missing' }],
    );

    expect(outcome.exitCode).toBe(1);
    expect(outcome.stdout).toStrictEqual([]);
    expect(outcome.stderr[0]).toMatch(/4 corpus pin violation/u);
    expect(outcome.stderr).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/corpus\/pinned-1\.0\.0\.json.*sha256 differs/u),
        expect.stringMatching(/library\/project\/stray\.json.*not pinned/u),
        '  fixtures/suite/tests/items.json: is missing',
        '  docs/LICENCE.txt: is missing',
      ]),
    );
  });
});
