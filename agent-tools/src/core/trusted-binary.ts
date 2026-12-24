/**
 * The one lookup behind the trusted-binary resolvers of agent tooling.
 *
 * @remarks
 * A command looked up by name through `PATH` can be shadowed (SonarCloud
 * S4036). This lookup probes a fixed list of directories by absolute path and
 * never consults `PATH`. `trusted-git.ts`, `trusted-pnpm.ts` and
 * `trusted-gitleaks.ts` each give it their own directories and remedy.
 *
 * @packageDocumentation
 */

/** Existence probe: whether `candidate` is there. Injected, so that a resolver is testable without a real filesystem. */
export type PathExists = (candidate: string) => boolean;

/** What a trusted-binary resolver declares. */
export interface TrustedBinary {
  /** The command's name. */
  readonly name: string;
  /** The absolute directories searched, in order. */
  readonly directories: readonly string[];
  /** What the error says after the directories searched: what to do about it. */
  readonly remedy: string;
}

/**
 * Resolve the absolute path of a binary from its fixed list of directories.
 *
 * @param binary - The binary's name, directories and remedy.
 * @param exists - Existence probe.
 * @returns The absolute path in the first directory that holds the binary.
 * @throws when none holds it, naming the directories searched and the remedy.
 */
export function resolveTrustedBinary(
  { name, directories, remedy }: TrustedBinary,
  exists: PathExists,
): string {
  const found = directories
    .map((directory) => `${directory}/${name}`)
    .find((candidate) => exists(candidate));
  if (found === undefined) {
    throw new Error(
      `No trusted ${name} binary found. Searched: ${directories.join(', ')}. ${remedy}`,
    );
  }
  return found;
}
