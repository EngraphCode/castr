import { existsSync } from 'node:fs';
import path from 'node:path';
import { execPath } from 'node:process';

import { describe, expect, it } from 'vitest';

import { commitlintCommand } from './commitlint-command.js';

describe('commitlintCommand', () => {
  it('runs the installed commitlint on the running node, with only the trusted git on PATH', () => {
    const { command, args, searchPath } = commitlintCommand('/tmp/message', '/usr/bin/git');
    const [script, ...rest] = args;

    expect(command).toBe(execPath);
    expect(path.isAbsolute(script)).toBe(true);
    expect(existsSync(script)).toBe(true);
    expect(rest).toStrictEqual(['--edit', '/tmp/message']);
    expect(searchPath).toBe('/usr/bin');
  });
});
