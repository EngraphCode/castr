/**
 * Reads the commit message file that git names to the `commit-msg` hook.
 *
 * @packageDocumentation
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';

import { assertPathWithinBase } from '../core/path-containment.js';
import { resolveTrustedGit } from '../core/trusted-git.js';

/** The IO that {@link readCommitMessageFile} performs, injectable for tests. */
export interface CommitMessageIo {
  /** The absolute git directory of the current worktree. */
  readonly resolveGitDir: () => string;
  /** Resolves a path to its canonical absolute form. */
  readonly realpath: (path: string) => string;
  /** Reads a file as UTF-8 text. */
  readonly readFile: (path: string) => string;
}

const nodeCommitMessageIo: CommitMessageIo = {
  resolveGitDir: () =>
    execFileSync(resolveTrustedGit(), ['rev-parse', '--absolute-git-dir'], {
      encoding: 'utf8',
    }).trim(),
  realpath: (path) => realpathSync(path),
  readFile: (path) => readFileSync(path, 'utf8'),
};

/**
 * Read a commit message file, refusing any path outside the git directory.
 *
 * @remarks
 * The base is the git directory and not the repository root, because the git
 * directory of a linked worktree, where its `COMMIT_EDITMSG` is kept, lies
 * outside that worktree's own files.
 *
 * @param commitMsgFile - The path given to the hook.
 * @param io - IO seams; the default is the real filesystem and git.
 * @returns The text of the commit message.
 * @throws `Error` when the path is outside the git directory or unreadable, or
 *   when the git directory cannot be found.
 */
export function readCommitMessageFile(
  commitMsgFile: string,
  io: CommitMessageIo = nodeCommitMessageIo,
): string {
  return io.readFile(assertPathWithinBase(commitMsgFile, io.resolveGitDir(), io.realpath));
}
