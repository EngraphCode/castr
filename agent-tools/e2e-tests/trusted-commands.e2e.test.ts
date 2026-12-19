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

/** Stand for the gates and checks the CLIs run through pnpm: each says that it ran. */
const SCRIPTS = {
  'portability:check': 'echo portability ran',
  'repo-validators:check': 'echo validators ran',
  'practice:fitness:strict-hard': 'echo fitness ran',
  'practice:vocabulary': 'echo vocabulary ran',
  'agent-tools:check-commit-message': 'echo message check ran',
  'agent-tools:check-commit-skill-advisories': 'echo advisories ran',
};

interface Fixture {
  /** A real repository whose one file, untracked, is a manifest with the scripts the CLIs run. */
  readonly repository: string;
  /** Run the trusted git in the repository. */
  readonly git: (...args: readonly string[]) => void;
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
      // The real pnpm is a script for the node it finds on PATH.
      PATH: `${bin}:${path.dirname(execPath)}:/usr/bin:/bin`,
    };
    for (const name of ['git', 'pnpm', 'commitlint']) {
      writeFileSync(
        path.join(bin, name),
        `#!/bin/sh\necho ${name} >> '${record}'\necho stand-in\nexit 1\n`,
        { mode: 0o755 },
      );
    }
    const git = (...args: readonly string[]): void => {
      execFileSync(resolveTrustedGit(), args, { cwd: repository, env });
    };
    git('init', '--quiet');
    writeFileSync(path.join(repository, 'package.json'), JSON.stringify({ scripts: SCRIPTS }));
    check({
      repository,
      git,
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

  it('claude-agent-ops preflight runs its gates through the real pnpm', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      const result = run('bin/claude-agent-ops.ts', ['preflight'], repository);

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('PASS pnpm portability:check');
      expect(result.stdout).toContain('PASS pnpm repo-validators:check');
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

  it('check-commit-message gives no verdict when commitlint cannot load its config', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      writeFileSync(
        path.join(repository, 'commitlint.config.mjs'),
        "throw new Error('broken config');\n",
      );

      const result = run(
        'commit-advisories/check-commit-message.ts',
        ['-m', 'fix: cure a thing'],
        repository,
      );

      expect(standInsStarted()).toBe('');
      expect(result.stderr).toContain('broken config');
      expect(result.status).toBe(2);
    });
  });

  it('practice-substrate reads the git topology', () => {
    withStandIns(({ repository, git, run, standInsStarted }) => {
      const commit = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit'];
      git(...commit, '--quiet', '--allow-empty', '-m', 'chore: start');
      mkdirSync(path.join(repository, '.agent/memory'), { recursive: true });
      writeFileSync(path.join(repository, '.agent/memory/note.md'), '# Note\n');
      git('add', '--', '.agent/memory/note.md');
      git(...commit, '--quiet', '-m', 'docs: add a note');

      const result = run(
        'bin/practice-substrate.ts',
        ['check', '--mode', 'report', '--target-ref', 'HEAD'],
        repository,
      );

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('memory-state-non-merge-topology');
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

  it('repo-check lints the staged Markdown', () => {
    withStandIns(({ repository, git, run, standInsStarted }) => {
      writeFileSync(path.join(repository, 'staged.md'), '# Staged\n');
      git('add', '--', 'staged.md');
      const binaries = path.join(repository, 'node_modules/.bin');
      mkdirSync(binaries, { recursive: true });
      writeFileSync(
        path.join(binaries, 'markdownlint-cli2'),
        '#!/bin/sh\necho "linted with $*"\n',
        { mode: 0o755 },
      );

      const result = run('repo-check/repo-check.ts', ['markdownlint-staged'], repository);

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('linted with --no-globs staged.md');
    });
  });

  it('check-commit-skill-advisories runs its checks through the real pnpm', () => {
    withStandIns(({ repository, run, standInsStarted }) => {
      const result = run(
        'commit-advisories/check-commit-skill-advisories.ts',
        ['-m', 'fix: cure a thing'],
        repository,
      );

      expect(standInsStarted()).toBe('');
      expect(result.stdout).toMatch(/fitness ran[^]*vocabulary ran[^]*message check ran/u);
    });
  });

  it('commit-queue commit runs its advisory checks through the real pnpm', () => {
    withStandIns(({ repository, git, run, standInsStarted }) => {
      const subject = 'fix: cure a thing';
      const intentId = '11111111-1111-4111-8111-111111111111';
      // The CLI takes the registry path relative to the repository.
      const registry = '../active-claims.json';
      const message = path.join(path.dirname(repository), 'message');
      const queue = (...args: readonly string[]) =>
        run('bin/agent-tools.ts', ['commit-queue', ...args, '--registry', registry], repository);
      writeFileSync(message, `${subject}\n`);
      writeFileSync(
        path.join(repository, registry),
        JSON.stringify({
          schema_version: '1.3.0',
          claims: [],
          commit_queue: [
            {
              intent_id: intentId,
              claim_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              agent_id: {
                agent_name: 'Prismatic Waxing Constellation',
                platform: 'codex',
                model: 'gpt-5.5',
                session_id_prefix: '019dcd',
                id: 'e2e793c7-923e-5baa-97f0-2bedfb9b6b50',
              },
              files: ['package.json'],
              commit_subject: subject,
              queued_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
              expires_at: '2099-01-01T00:00:00Z',
              phase: 'queued',
            },
          ],
        }),
      );
      git('add', '--', 'package.json');
      const recorded = queue('record-staged', '--intent-id', intentId);

      const result = queue('commit', '--intent-id', intentId, '--message-file', message);

      expect(recorded.stderr).toBe('');
      expect(standInsStarted()).toBe('');
      expect(result.stdout).toContain('advisories ran');
    });
  });
});
