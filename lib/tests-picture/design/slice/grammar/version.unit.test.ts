import { describe, expect, it } from 'vitest';

import { printVersion, readVersion } from './version.js';

describe('the version of OpenAPI a document is in', () => {
  it.each([
    ['3.1.0', { major: 3n, minor: 1n, patch: 0n }],
    ['3.2.0', { major: 3n, minor: 2n, patch: 0n }],
    ['3.1.10', { major: 3n, minor: 1n, patch: 10n }],
    ['3.0.0-rc2', { major: 3n, minor: 0n, patch: 0n, label: 'rc2' }],
    ['3.1.0-a-b.1', { major: 3n, minor: 1n, patch: 0n, label: 'a-b.1' }],
  ])('%s is its parts, and its parts are printed as it', (text, version) => {
    expect(readVersion(text)).toEqual(version);
    expect(printVersion(version)).toBe(text);
  });

  it.each(['', '3', '3.1', '2.0', '3.1.', '3.1.0.', '3.1.0-', '3.1.0rc1', 'v3.1.0', ' 3.1.0'])(
    '%j is none',
    (text) => {
      expect(readVersion(text)).toBeUndefined();
    },
  );

  it.each(['03.1.0', '3.01.0', '3.1.00'])(
    '%j is none, for the zero before a number would be lost',
    (text) => {
      expect(readVersion(text)).toBeUndefined();
    },
  );
});
