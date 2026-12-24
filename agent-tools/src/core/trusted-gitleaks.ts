/**
 * The `gitleaks` binary that the commit's secret scan runs, by absolute path.
 *
 * @remarks
 * `trusted-binary.ts` says why it is not looked up by name. The directories
 * are where Homebrew, a release unpacked by hand and a distribution put it.
 *
 * @packageDocumentation
 */

import { resolveTrustedBinary, type PathExists } from './trusted-binary.js';

/** The directories searched for `gitleaks`, in order, never through `PATH`. */
const TRUSTED_GITLEAKS_DIRS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'] as const;

/**
 * Resolve the absolute path of `gitleaks` from the fixed list of directories.
 *
 * @param exists - Existence probe.
 * @returns The absolute path of a trusted `gitleaks`.
 * @throws when no directory in the list holds it; the message says how to install it.
 */
export function resolveTrustedGitleaks(exists: PathExists): string {
  return resolveTrustedBinary(
    {
      name: 'gitleaks',
      directories: TRUSTED_GITLEAKS_DIRS,
      remedy:
        'Install it, then try again: `brew install gitleaks` on macOS, or unpack a release from ' +
        'https://github.com/gitleaks/gitleaks/releases into /usr/local/bin. ' +
        'If it is installed elsewhere, such as ~/go/bin or ~/.local/bin, ' +
        'symlink it into one of those directories.',
    },
    exists,
  );
}
