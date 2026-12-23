import { dirname } from 'node:path';
import { execPath } from 'node:process';
import { fileURLToPath } from 'node:url';

/** An absolute command, its arguments and the `PATH` it runs with, ready to spawn. */
export interface CommitlintCommand {
  readonly command: string;
  readonly args: readonly [script: string, ...rest: string[]];
  readonly searchPath: string;
}

/**
 * How to start the commitlint this workspace pins: its installed entry script,
 * on the running node, both by absolute path.
 *
 * commitlint itself starts `git` by name, to read `core.commentChar`, so its
 * `PATH` holds the trusted git's directory and nothing else.
 *
 * @param messageFile - The file holding the commit message.
 * @param gitBinary - Absolute path of the trusted git.
 */
export function commitlintCommand(messageFile: string, gitBinary: string): CommitlintCommand {
  const script = fileURLToPath(import.meta.resolve('@commitlint/cli/cli.js'));
  return {
    command: execPath,
    args: [script, '--strict', '--edit', messageFile],
    searchPath: dirname(gitBinary),
  };
}

/**
 * The exit code of `check-commit-message` for a commitlint exit status.
 *
 * Outside strict mode commitlint exits 1 both for a bad message and when it
 * cannot load its configuration. Strict mode keeps the two apart: it exits 3
 * for errors and 2 for warnings alone, which the commit-msg hook lets through.
 * Any other status, or none, is a commitlint that gave no verdict.
 *
 * @param status - commitlint's exit status in strict mode, or `null` if it never finished.
 * @returns 0 when the message conforms, 1 when it does not, 2 when there is no verdict.
 */
export function exitCodeForCommitlintStatus(status: number | null): 0 | 1 | 2 {
  if (status === 0 || status === 2) {
    return 0;
  }
  return status === 3 ? 1 : 2;
}
