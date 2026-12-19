import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execPath } from 'node:process';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { resolveTrustedGit } from '../src/core/trusted-git.js';

const agentToolsRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const guardArguments = [
  '--import',
  import.meta.resolve('tsx'),
  path.join(agentToolsRoot, 'src/version-guard/prevent-accidental-major-version.ts'),
];

/**
 * The whole environment of each child process: a GIT_DIR inherited from a hook
 * that runs this suite would point the fixtures at the real repository.
 */
const ENVIRONMENT = {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

interface Fixture {
  /** Holds the repository, with room beside it for files outside any git directory. */
  readonly root: string;
  readonly repository: string;
}

function git(cwd: string, args: readonly string[]): string {
  return execFileSync(resolveTrustedGit(), args, { cwd, encoding: 'utf8', env: ENVIRONMENT });
}

/** A real repository whose `commit-msg` hook is the guard. */
function withGuardedRepository(run: (fixture: Fixture) => void): void {
  const root = mkdtempSync(path.join(tmpdir(), 'major-version-guard-'));
  try {
    const repository = path.join(root, 'repository');
    git(root, ['init', '--quiet', repository]);
    const command = [execPath, ...guardArguments].map((part) => `'${part}'`).join(' ');
    writeFileSync(
      path.join(repository, '.git/hooks/commit-msg'),
      `#!/bin/sh\nexec ${command} "$1"\n`,
      { mode: 0o755 },
    );
    run({ root, repository });
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

function commit(cwd: string, message: string) {
  return spawnSync(resolveTrustedGit(), ['commit', '--allow-empty', '-m', message], {
    cwd,
    encoding: 'utf8',
    env: ENVIRONMENT,
  });
}

function runGuard(cwd: string, messageFile: string) {
  return spawnSync(execPath, [...guardArguments, messageFile], {
    cwd,
    encoding: 'utf8',
    env: ENVIRONMENT,
  });
}

describe('major-version guard as a commit-msg hook', () => {
  it('lets an ordinary commit through and blocks a breaking one', () => {
    withGuardedRepository(({ repository }) => {
      expect(commit(repository, 'feat: add a thing').status).toBe(0);

      const blocked = commit(repository, 'feat!: drop a thing');

      expect(blocked.status).not.toBe(0);
      expect(blocked.stderr).toContain('MAJOR VERSION BUMP DETECTED');
      expect(git(repository, ['log', '--format=%s']).trim()).toBe('feat: add a thing');
    });
  });

  it('reads the message of a linked worktree, whose git directory is outside it', () => {
    withGuardedRepository(({ root, repository }) => {
      commit(repository, 'feat: add a thing');
      const worktree = path.join(root, 'lane');
      git(repository, ['worktree', 'add', '--quiet', '-b', 'lane', worktree]);

      expect(commit(worktree, 'fix: mend a thing').status).toBe(0);
      expect(commit(worktree, 'fix!: break a thing').stderr).toContain(
        'MAJOR VERSION BUMP DETECTED',
      );
    });
  });

  it('refuses a file outside the git directory, named directly or through a link', () => {
    withGuardedRepository(({ root, repository }) => {
      const outside = path.join(root, 'outside.txt');
      writeFileSync(outside, 'feat: add a thing');
      const link = path.join(repository, '.git/LINKED_MESSAGE');
      symlinkSync(outside, link);

      for (const messageFile of [outside, link]) {
        const result = runGuard(repository, messageFile);

        expect(result.status).toBe(1);
        expect(result.stderr).toContain('Refusing path outside the permitted base');
      }
    });
  });
});
