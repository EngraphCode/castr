import { describe, expect, it } from 'vitest';

import { resolveTrustedGitleaks } from './trusted-gitleaks.js';

describe('resolveTrustedGitleaks', () => {
  it('returns the first trusted directory that holds gitleaks', () => {
    const present = ['/usr/bin/gitleaks', '/usr/local/bin/gitleaks'];
    const exists = (candidate: string): boolean => present.includes(candidate);

    expect(resolveTrustedGitleaks(exists)).toBe('/usr/local/bin/gitleaks');
  });

  it('throws an error that names the searched directories and how to install it', () => {
    const resolve = (): string => resolveTrustedGitleaks(() => false);

    expect(resolve).toThrow(/Searched: \/opt\/homebrew\/bin, \/usr\/local\/bin, \/usr\/bin\./);
    expect(resolve).toThrow(/brew install gitleaks/);
    expect(resolve).toThrow(/symlink it into one of those directories/);
  });
});
