/**
 * Containment check for paths that arrive from outside the program, such as a
 * command-line argument, before they reach a file read (SonarCloud S8707).
 *
 * @packageDocumentation
 */

import { sep } from 'node:path';

/**
 * Return the canonical form of `candidatePath`, refusing it unless it lies
 * inside `baseDir`.
 *
 * @remarks
 * Both paths are canonicalised first, so `..` segments and symbolic links are
 * resolved before the comparison: a link inside the base that leads outside it
 * is refused, which a check on the written path would accept. The base is
 * compared with a trailing separator, so a sibling that only shares its name
 * as a prefix (`/repo-other` beside `/repo`) is refused too.
 *
 * Read the returned path, not the one passed in.
 *
 * @param candidatePath - The path to check.
 * @param baseDir - The directory it must lie inside.
 * @param realpath - Resolves a path to its canonical absolute form, and throws
 *   when it does not exist.
 * @returns The canonical candidate path.
 * @throws `Error` when the candidate is outside the base, or either path does
 *   not exist.
 */
export function assertPathWithinBase(
  candidatePath: string,
  baseDir: string,
  realpath: (path: string) => string,
): string {
  const realBase = realpath(baseDir);
  const realCandidate = realpath(candidatePath);
  const basePrefix = realBase.endsWith(sep) ? realBase : `${realBase}${sep}`;

  if (!realCandidate.startsWith(basePrefix)) {
    throw new Error(
      `Refusing path outside the permitted base: '${candidatePath}' resolves to '${realCandidate}', which is not inside '${realBase}'.`,
    );
  }

  return realCandidate;
}
