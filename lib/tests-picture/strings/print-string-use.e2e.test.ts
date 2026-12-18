/**
 * The count as a command, run over a small source folder written for the test.
 */

import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const run = promisify(execFile);
const COMMAND = fileURLToPath(new URL('print-string-use.ts', import.meta.url));
const TEMP_ROOT = fileURLToPath(new URL('../.tmp/', import.meta.url));

const SOURCE = `export function shout(text: string): string {
  if (text.trim() === '') {
    throw new Error(\`nothing in \${text}\`);
  }
  return \`\${text}!\`;
}
`;

let project = '';

function count(directory: string): Promise<{ stdout: string }> {
  return run(process.execPath, ['--import', 'tsx', COMMAND, join(project, directory)]);
}

beforeEach(async () => {
  await mkdir(TEMP_ROOT, { recursive: true });
  project = await mkdtemp(join(TEMP_ROOT, 'strings-'));
  await mkdir(join(project, 'source'));
  await mkdir(join(project, 'empty'));
  await writeFile(
    join(project, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { strict: true, types: [] }, include: ['source'] }),
  );
  await writeFile(join(project, 'source', 'shout.ts'), SOURCE);
  await writeFile(join(project, 'source', 'none.ts'), 'export const one = 1;\n');
  await writeFile(join(project, 'source', 'shout.unit.test.ts'), SOURCE);
});

afterEach(async () => {
  await rm(project, { recursive: true, force: true });
});

describe('the count of string use', () => {
  it('prints the uses by kind, and apart from them those that word a diagnostic', async () => {
    const { stdout } = await count('source');

    expect(stdout).toBe(
      '2 uses of strings in 1 of 2 files: S1 I0 J0 R0 T1 C0 W0 M0 G0 Y0\n' +
        'Apart from these, 1 in the wording of diagnostics: S0 I0 J0 R0 T1 C0 W0 M0 G0 Y0\n',
    );
  });

  it('refuses a folder with no source, which would otherwise count as none', async () => {
    await expect(count('empty')).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('no source to count'),
    });
  });

  it('refuses source that does not compile, whose types would be missing from the count', async () => {
    await writeFile(join(project, 'source', 'broken.ts'), `import 'missing-package';\n`);

    await expect(count('source')).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('does not compile'),
    });
  });
});
