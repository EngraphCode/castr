import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { isExecutableFile, resolveTrustedPnpm } from './trusted-pnpm.js';

describe('resolveTrustedPnpm on a real file system', () => {
  it('passes over a directory and a file that cannot be run', () => {
    const home = mkdtempSync(path.join(tmpdir(), 'trusted-pnpm-'));
    try {
      const directory = path.join(home, 'Library/pnpm/bin/pnpm');
      const plainFile = path.join(home, 'Library/pnpm/pnpm');
      const runnable = path.join(home, '.local/share/pnpm/bin/pnpm');
      mkdirSync(directory, { recursive: true });
      writeFileSync(plainFile, '', { mode: 0o644 });
      mkdirSync(path.dirname(runnable), { recursive: true });
      writeFileSync(runnable, '#!/bin/sh\n', { mode: 0o755 });

      // Only the places under this home: the host may have a pnpm of its own.
      const probe = (candidate: string) =>
        candidate.startsWith(home) && isExecutableFile(candidate);

      expect(resolveTrustedPnpm(probe, path.join(home, 'node'), home)).toBe(runnable);
    } finally {
      rmSync(home, { force: true, recursive: true });
    }
  });
});
