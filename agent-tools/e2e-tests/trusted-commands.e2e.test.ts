import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execPath } from 'node:process';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { resolveTrustedGit } from '../src/core/trusted-git.js';

const agentToolsRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tsx = import.meta.resolve('tsx');

interface Fixture {
  /** A real repository holding one untracked file. */
  readonly repository: string;
  /** Run a source CLI with stand-in commands first on its `PATH`. */
  readonly run: (
    cli: string,
    args: readonly string[],
    cwd: string,
  ) => { readonly status: number | null; readonly stdout: string; readonly stderr: string };
  /** The stand-ins that were started, one name per start. */
  readonly standInsStarted: () => string;
}

/**
 * Put stand-ins named `git`, `pnpm` and `commitlint` first on `PATH`. Each
 * records that it was started and fails, so a command looked up by name is
 * both seen and unable to do its work.
 */
function withStandIns(check: (fixture: Fixture) => void): void {
  const root = mkdtempSync(path.join(tmpdir(), 'trusted-commands-'));
  try {
    const repository = path.join(root, 'repository');
    const bin = path.join(root, 'bin');
    const record = path.join(root, 'started');
    mkdirSync(repository);
    mkdirSync(bin);
    // The whole environment: a GIT_DIR inherited from a hook that runs this
    // suite would point the fixture at the real repository.
    const env = {
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_SYSTEM: '/dev/null',
      HOME: root,
      PATH: `${bin}:/usr/bin:/bin`,
    };
    for (const name of ['git', 'pnpm', 'commitlint']) {
      writeFileSync(
        path.join(bin, name),
        `#!/bin/sh\necho ${name} >> '${record}'\necho stand-in\nexit 1\n`,
        { mode: 0o755 },
      );
    }
    execFileSync(resolveTrustedGit(), ['init', '--quiet'], { cwd: repository, env });
    writeFileSync(path.join(repository, 'untracked.txt'), '');
    check({
      repository,
      run: (cli, args, cwd) =>
        spawnSync(execPath, ['--import', tsx, path.join(agentToolsRoot, 'src', cli), ...args], {
          cwd,
          encoding: 'utf8',
          env,
        }),
      standInsStarted: () => (existsSync(record) ? readFileSync(record, 'utf8') : ''),
    });
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

describe('commands are started by absolute path, never by a PATH search', () => {
  it('validate-arc-channels reads the tracked channels', () => {
    withStandIns(({ run, standInsStarted }) => {
      const result = run('validators/arc-channels/validate-arc-channels.ts', [], agentToolsRoot);

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('validate-arc-channels: OK');
    });
  });

  it('arc-next-colour finds the primary checkout', () => {
    withStandIns(({ run, standInsStarted }) => {
      const result = run('arc/arc-next-colour-cli.ts', [], agentToolsRoot);

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('next free index: ');
    });
  });

  it('commit-queue finds the repository it is run in', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      const result = run('bin/agent-tools.ts', ['commit-queue', 'status'], repository);

      expect(standInsStarted()).toBe('');
      expect(result.stderr).not.toContain('Command failed');
    });
  });

  it('claude-agent-ops counts the changed files', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      const result = run('bin/claude-agent-ops.ts', ['commit-ready'], repository);

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('main working tree changed files: 1');
    });
  });

  it('claude-agent-ops preflight starts no stand-in for its pnpm gates', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      const result = run('bin/claude-agent-ops.ts', ['preflight'], repository);

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('FAIL Working tree has changes');
    });
  });

  it('check-commit-message passes a good message and refuses a bad one', () => {
    withStandIns(({ run, standInsStarted }) => {
      const cli = 'commit-advisories/check-commit-message.ts';

      const good = run(cli, ['-m', 'fix: cure a thing'], agentToolsRoot);
      const bad = run(cli, ['-m', 'no type here'], agentToolsRoot);

      expect(standInsStarted()).toBe('');
      expect(good.status).toBe(0);
      expect(bad.status).toBe(1);
      expect(bad.stdout).toContain('type-empty');
    });
  });

  it('check-commit-message gives no verdict outside a repository', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      const result = run(
        'commit-advisories/check-commit-message.ts',
        ['-m', 'fix: cure a thing'],
        path.dirname(repository),
      );

      expect(standInsStarted()).toBe('');
      expect(result.status).toBe(2);
      expect(result.stderr).toContain('check-commit-message: commitlint could not be run');
    });
  });
});
