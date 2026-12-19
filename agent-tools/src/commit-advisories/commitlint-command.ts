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
    args: [script, '--edit', messageFile],
    searchPath: dirname(gitBinary),
  };
}
