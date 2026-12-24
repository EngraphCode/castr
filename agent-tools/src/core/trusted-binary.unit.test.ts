import { describe, expect, it } from 'vitest';

import { resolveTrustedBinary } from './trusted-binary.js';

const TOOL = { name: 'tool', directories: ['/first', '/second'], remedy: 'Install the tool.' };

describe('resolveTrustedBinary', () => {
  it('returns the earliest directory that holds the binary when several do', () => {
    expect(resolveTrustedBinary(TOOL, () => true)).toBe('/first/tool');
  });

  it('passes over a directory that does not hold it', () => {
    expect(resolveTrustedBinary(TOOL, (candidate) => candidate === '/second/tool')).toBe(
      '/second/tool',
    );
  });

  it('throws an error that names the binary, the searched directories and the remedy', () => {
    expect(() => resolveTrustedBinary(TOOL, () => false)).toThrow(
      'No trusted tool binary found. Searched: /first, /second. Install the tool.',
    );
  });
});
