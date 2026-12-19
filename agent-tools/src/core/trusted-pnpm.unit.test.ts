import { describe, expect, it } from 'vitest';

import { resolveTrustedPnpm } from './trusted-pnpm.js';

const NODE = '/versions/node/bin/node';
const HOME = '/account';

function resolveAmong(present: readonly string[]): string {
  return resolveTrustedPnpm({
    exists: (candidate) => present.includes(candidate),
    nodePath: NODE,
    homeDirectory: HOME,
  });
}

describe('resolveTrustedPnpm', () => {
  it.each([
    '/versions/node/bin/pnpm',
    '/opt/homebrew/bin/pnpm',
    '/usr/local/bin/pnpm',
    '/usr/bin/pnpm',
    '/account/Library/pnpm/bin/pnpm',
    '/account/Library/pnpm/pnpm',
    '/account/.local/share/pnpm/bin/pnpm',
    '/account/.local/share/pnpm/pnpm',
  ])('finds pnpm at %s', (location) => {
    expect(resolveAmong([location])).toBe(location);
  });

  it('prefers the pnpm installed beside the running node', () => {
    expect(resolveAmong(['/usr/bin/pnpm', '/versions/node/bin/pnpm'])).toBe(
      '/versions/node/bin/pnpm',
    );
  });

  it('throws an error naming the searched places and the remedy when there is none', () => {
    expect(() => resolveAmong(['/elsewhere/pnpm'])).toThrow(
      /No trusted pnpm binary found\. Searched: \/versions\/node\/bin, .*symlink it into one of/u,
    );
  });
});
