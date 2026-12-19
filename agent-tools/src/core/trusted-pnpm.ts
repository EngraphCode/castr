/**
 * The `pnpm` binary agent tooling starts, resolved by ABSOLUTE path.
 *
 * @remarks
 * The companion of `trusted-git.ts`, for the same rule (SonarCloud S4036): the
 * security property is the fixed absolute path, and `PATH` is never consulted.
 * pnpm is seldom in a system directory, so the fixed places are where its own
 * installers put it: beside the running node (npm, corepack), Homebrew and the
 * system directories, and pnpm's standard home under the account's home
 * directory. That home directory is read from the account database, not from
 * the `HOME` or `PNPM_HOME` variables.
 *
 * @packageDocumentation
 */

import { existsSync } from 'node:fs';
import { userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { execPath } from 'node:process';

import type { PathExists } from './trusted-git.js';

/** Fixed system directories that may hold `pnpm`. */
const SYSTEM_DIRS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'] as const;

/** pnpm's standard homes on macOS and Linux, relative to the account's home directory. */
const PNPM_HOMES = ['Library/pnpm', '.local/share/pnpm'] as const;

/**
 * Resolve the absolute path to `pnpm` from the fixed places its installers use.
 *
 * @param exists - Existence probe; defaults to `node:fs` `existsSync`.
 * @param nodePath - Absolute path of the node to look beside; defaults to the running one.
 * @param homeDirectory - The account's home directory; defaults to the account database's.
 * @returns The absolute path to a trusted `pnpm` binary.
 * @throws when no `pnpm` exists in any of them, naming the places searched and the remedy.
 */
export function resolveTrustedPnpm(
  exists: PathExists = existsSync,
  nodePath: string = execPath,
  homeDirectory: string = userInfo().homedir,
): string {
  const directories = [
    dirname(nodePath),
    ...SYSTEM_DIRS,
    ...PNPM_HOMES.flatMap((home) => [join(homeDirectory, home, 'bin'), join(homeDirectory, home)]),
  ];
  const found = directories
    .map((directory) => join(directory, 'pnpm'))
    .find((candidate) => exists(candidate));
  if (found === undefined) {
    throw new Error(
      `No trusted pnpm binary found. Searched: ${directories.join(', ')}. ` +
        `pnpm is resolved by a fixed absolute path from these places (never via PATH) ` +
        `to defeat PATH-search hijacking (SonarCloud S4036). ` +
        `If pnpm is installed elsewhere, symlink it into one of those directories.`,
    );
  }
  return found;
}
