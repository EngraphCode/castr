import { existsSync } from 'node:fs';
import path from 'node:path';
import { execPath } from 'node:process';

import { describe, expect, it } from 'vitest';

import { commitlintCommand, exitCodeForCommitlintStatus } from './commitlint-command.js';

describe('commitlintCommand', () => {
  it('runs the installed commitlint on the running node, with only the trusted git on PATH', () => {
    const { command, args, searchPath } = commitlintCommand('/tmp/message', '/usr/bin/git');
    const [script, ...rest] = args;

    expect(command).toBe(execPath);
    expect(path.isAbsolute(script)).toBe(true);
    expect(existsSync(script)).toBe(true);
    expect(rest).toStrictEqual(['--strict', '--edit', '/tmp/message']);
    expect(searchPath).toBe('/usr/bin');
  });
});

describe('exitCodeForCommitlintStatus', () => {
  it.each([
    { status: 0, meaning: 'a clean message', exitCode: 0 },
    { status: 2, meaning: 'warnings alone', exitCode: 0 },
    { status: 3, meaning: 'errors', exitCode: 1 },
    { status: 1, meaning: 'a commitlint that broke', exitCode: 2 },
    { status: 9, meaning: 'an invalid argument', exitCode: 2 },
    { status: null, meaning: 'a commitlint that never finished', exitCode: 2 },
  ])('reads status $status, $meaning, as $exitCode', ({ status, exitCode }) => {
    expect(exitCodeForCommitlintStatus(status)).toBe(exitCode);
  });
});
