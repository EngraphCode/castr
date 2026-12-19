import { describe, expect, it } from 'vitest';

import { type CommitMessageIo, readCommitMessageFile } from './commit-message-file.js';

const GIT_DIR = '/repo/.git/worktrees/lane';
const MESSAGE = 'feat: add a thing';

/** In-memory io: `links` maps a requested path to the real path it leads to. */
function makeIo(links: Readonly<Record<string, string>> = {}): CommitMessageIo {
  return {
    resolveGitDir: () => GIT_DIR,
    realpath: (path) => links[path] ?? path,
    readFile: () => MESSAGE,
  };
}

describe('readCommitMessageFile', () => {
  it('reads the message git keeps in a linked worktree git directory', () => {
    expect(readCommitMessageFile(`${GIT_DIR}/COMMIT_EDITMSG`, makeIo())).toBe(MESSAGE);
  });

  it('refuses a file outside the git directory', () => {
    expect(() => readCommitMessageFile('/etc/passwd', makeIo())).toThrow(
      'Refusing path outside the permitted base',
    );
  });

  it('refuses a symbolic link in the git directory that leads outside it', () => {
    const link = `${GIT_DIR}/COMMIT_EDITMSG`;

    expect(() => readCommitMessageFile(link, makeIo({ [link]: '/etc/passwd' }))).toThrow(
      'Refusing path outside the permitted base',
    );
  });
});
