/**
 * The count as a command, run over a small source folder written for the test.
 */

import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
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

function count(directory: string, ...options: string[]): Promise<{ stdout: string }> {
  return run(process.execPath, ['--import', 'tsx', COMMAND, ...options, join(project, directory)]);
}

beforeEach(async () => {
  await mkdir(TEMP_ROOT, { recursive: true });
  project = await mkdtemp(join(TEMP_ROOT, 'strings-'));
  await mkdir(join(project, 'source'));
  await mkdir(join(project, 'empty'));
  await writeFile(
    join(project, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { strict: true, types: [], skipLibCheck: true },
      include: ['source'],
    }),
  );
  await writeFile(join(project, 'source', 'shout.ts'), SOURCE);
  await writeFile(join(project, 'source', 'none.ts'), 'export const one = 1;\n');
  await writeFile(join(project, 'source', 'shout.unit.test.ts'), SOURCE);
});

afterEach(async () => {
  await rm(project, { recursive: true, force: true });
});

// Each test starts the command, which loads the compiler and a whole project.
describe('the count of string use', { timeout: 30_000 }, () => {
  it('prints the uses by kind, and apart from them those that word a diagnostic', async () => {
    const { stdout } = await count('source');

    expect(stdout).toBe(
      '2 uses of strings in 1 of 2 files: S1 I0 J0 R0 T1 C0 W0 M0 G0 Y0\n' +
        'Apart from these, 1 in the wording of diagnostics: S0 I0 J0 R0 T1 C0 W0 M0 G0 Y0\n',
    );
  });

  it('counts a name that only looks like a diagnostic, and the wider uses, when asked for all', async () => {
    await writeFile(
      join(project, 'source', 'catalogue.ts'),
      'export const catalogue = (of: string): string => `${String(of)}!`;\n',
    );

    const { stdout } = await count('source', '--all');

    expect(stdout).toBe('5 uses of strings in 2 of 3 files: S2 I0 J0 R0 T3 C0 W0 M0 G0 Y0\n');
  });

  it('counts every source file but a test when asked for all', async () => {
    await writeFile(join(project, 'source', 'scalar-guard.ts'), SOURCE);
    await writeFile(join(project, 'source', 'module.mts'), SOURCE);

    expect((await count('source')).stdout).toContain('2 uses of strings in 1 of 2 files');
    expect((await count('source', '--all')).stdout).toContain('9 uses of strings in 3 of 4 files');
  });

  it('refuses an option it does not have', async () => {
    await expect(count('source', '--al')).rejects.toMatchObject({ code: 1 });
  });

  it('refuses a folder outside the one it is run in, reached through a link too', async () => {
    const outside = fileURLToPath(new URL('../../..', import.meta.url));
    await symlink(outside, join(project, 'link'));

    const refused = { code: 1, stderr: expect.stringContaining('is not inside') };
    await expect(count('../../../..')).rejects.toMatchObject(refused);
    await expect(count('link')).rejects.toMatchObject(refused);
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

  it.each([
    ['source', 'beside.ts', `export { name } from 'missing-package';\n`],
    ['declarations', 'beside.d.ts', `export { name } from 'missing-package';\n`],
  ])('refuses a project broken outside the folder, in %s', async (_what, file, broken) => {
    await writeFile(join(project, file), broken);
    await writeFile(
      join(project, 'source', 'uses.ts'),
      `import { name } from '../beside.js';\nexport const cut = name.trim().slice(1);\n`,
    );

    await expect(count('source')).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringMatching(/beside\S* does not compile/),
    });
  });

  it('refuses a configuration that cannot be read', async () => {
    await writeFile(join(project, 'tsconfig.json'), '{ "compilerOptions": { "strict": tru } }');

    await expect(count('source')).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringContaining('does not compile'),
    });
  });
});
