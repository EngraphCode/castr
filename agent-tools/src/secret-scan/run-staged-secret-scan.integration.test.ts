import { describe, expect, it } from 'vitest';

import { type GitleaksRun } from './gitleaks-run.js';
import { runStagedSecretScan } from './run-staged-secret-scan.js';

/**
 * The commit's scan over an injected scanner: what it asks the scanner for, and
 * what a person who commits is told for each answer. Every answer but a clean
 * one refuses the commit.
 */

const CLEAN: GitleaksRun = { passes: true, stdout: '[]' };

/** What gitleaks reports for one finding; its text fields hold a marker that no message may show. */
function finding(file: string, line: number, rule: string): Record<string, string | number> {
  return { RuleID: rule, StartLine: line, File: file, Match: 'FOUND TEXT', Secret: 'FOUND TEXT' };
}

function scan(
  answer: GitleaksRun,
  host: { readonly indexFile?: string; readonly missing?: (path: string) => boolean } = {},
): { exit: number; said: string; asked: { gitleaks: string; args: readonly string[] }[] } {
  const asked: { gitleaks: string; args: readonly string[] }[] = [];
  const said: string[] = [];
  const exit = runStagedSecretScan({
    indexFile: host.indexFile,
    exists: (path) => !(host.missing?.(path) ?? false),
    run: (gitleaks, args) => {
      asked.push({ gitleaks, args });
      return answer;
    },
    say: (message) => said.push(message),
  });
  return { exit, said: said.join(''), asked };
}

describe('runStagedSecretScan', () => {
  it('asks a trusted gitleaks for what is staged, redacted, with its errors logged', () => {
    const { asked } = scan(CLEAN);

    expect(asked).toEqual([
      {
        gitleaks: '/opt/homebrew/bin/gitleaks',
        args: expect.arrayContaining([
          'git',
          '--staged',
          '--redact=100',
          '--log-level=debug',
          '--ignore-gitleaks-allow',
          '--config=./.gitleaks.toml',
          '--report-format=json',
          '--report-path=-',
        ]),
      },
    ]);
  });

  it('passes a clean scan and says nothing', () => {
    expect(scan(CLEAN)).toMatchObject({ exit: 0, said: '' });
  });

  it('refuses when gitleaks is in no trusted place, and says how to install it', () => {
    const { exit, said, asked } = scan(CLEAN, { missing: (path) => path.endsWith('/gitleaks') });

    expect(exit).toBe(1);
    expect(said).toContain('brew install gitleaks');
    expect(asked).toEqual([]);
  });

  it('refuses each finding by its file, line and rule, and shows none of its text', () => {
    const report = [finding('src/a.ts', 3, 'github-pat'), finding('notes/b c.md', 12, 'jwt')];
    const { exit, said } = scan({ passes: false, stdout: JSON.stringify(report) });

    expect(exit).toBe(1);
    expect(said).toContain('src/a.ts:3 (rule github-pat)');
    expect(said).toContain('notes/b c.md:12 (rule jwt)');
    expect(said).toContain('stage the file again');
    expect(said).not.toContain('FOUND TEXT');
  });

  it('says how a git commit id is written, so that nobody takes it out', () => {
    const report = [finding('notes/a.md', 3, 'generic-api-key')];
    const { exit, said } = scan({ passes: false, stdout: JSON.stringify(report) });

    expect(exit).toBe(1);
    expect(said).toContain('git cat-file -t <its first nine characters>');
    expect(said).toContain('write those nine characters');
  });

  it.each([
    ['found nothing before its error', '[]'],
    ['printed no report', ''],
    ['printed a report of another form', '{"findings":1}'],
  ])('refuses a scanner that failed and %s', (_case, stdout) => {
    const { exit, said } = scan({ passes: false, stdout });

    expect(exit).toBe(1);
    expect(said).toContain('gave no list of findings');
    expect(said).toContain('check that this gitleaks is 8.30.0 or later');
  });

  it('refuses when the index that git names is not there', () => {
    const indexFile = '.git/next-index.lock';
    const { exit, said } = scan(CLEAN, { indexFile, missing: (path) => path === indexFile });

    expect(exit).toBe(1);
    expect(said).toContain(indexFile);
    expect(said).toContain('Run `git commit` again');
    expect(said).toContain('unset GIT_INDEX_FILE first');
  });

  it('refuses when the file that has git show every file as text is missing', () => {
    const { exit, said, asked } = scan(CLEAN, {
      missing: (path) => path.endsWith('every-file-as-text.gitattributes'),
    });

    expect(exit).toBe(1);
    expect(said).toContain('The secret scan did not run');
    expect(said).toContain('every-file-as-text.gitattributes is missing');
    expect(said).toContain('git checkout origin/main --');
    expect(asked).toEqual([]);
  });

  it('scans when the index that git names is there', () => {
    expect(scan(CLEAN, { indexFile: '.git/index' })).toMatchObject({ exit: 0 });
  });
});
