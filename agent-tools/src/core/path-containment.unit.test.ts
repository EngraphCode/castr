import { describe, expect, it } from 'vitest';

import { assertPathWithinBase } from './path-containment.js';

/** Canonicaliser backed by a fixed map: a path missing from it does not exist. */
function realpathFrom(entries: Readonly<Record<string, string>>): (path: string) => string {
  return (path) => {
    const real = entries[path];
    if (real === undefined) {
      throw new Error(`ENOENT: ${path}`);
    }
    return real;
  };
}

describe('assertPathWithinBase', () => {
  it('returns the canonical path of a file inside the base', () => {
    const realpath = realpathFrom({ '/link': '/base', '/link/file': '/base/file' });

    expect(assertPathWithinBase('/link/file', '/link', realpath)).toBe('/base/file');
  });

  it.each([
    ['parent traversal', '/base/../etc/passwd', '/etc/passwd'],
    ['a symbolic link that leads outside', '/base/escape', '/etc/passwd'],
    ['a sibling that shares the base as a prefix', '/base-other/file', '/base-other/file'],
    ['the base itself', '/base', '/base'],
  ])('refuses %s', (_case, candidate, real) => {
    const realpath = realpathFrom({ '/base': '/base', [candidate]: real });

    expect(() => assertPathWithinBase(candidate, '/base', realpath)).toThrow(
      'Refusing path outside the permitted base',
    );
  });

  it('refuses a path that does not exist', () => {
    const realpath = realpathFrom({ '/base': '/base' });

    expect(() => assertPathWithinBase('/base/missing', '/base', realpath)).toThrow('ENOENT');
  });
});
