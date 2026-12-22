/**
 * The canonical form is for comparing two models and never for writing one: it puts in one
 * order what its source gave in another. This reads every file that reads, edits, closes or
 * writes a model, through the compiler, and finds none that asks for the canonical form.
 */

import { fileURLToPath } from 'node:url';

import { Project } from 'ts-morph';
import { describe, expect, it } from 'vitest';

const HERE = fileURLToPath(new URL('.', import.meta.url));

describe('the canonical form', () => {
  it('is asked for by no file of the prototype that is not a test, but that of a whole asks for that of a shape', () => {
    const project = new Project();
    project.addSourceFilesAtPaths([`${HERE}**/*.ts`, `!${HERE}**/*.test.ts`]);
    const askers = (file: string): readonly string[] =>
      project
        .getSourceFileOrThrow(`${HERE}${file}`)
        .getReferencingSourceFiles()
        .map((one) => one.getBaseName());

    expect(project.getSourceFiles().length).toBeGreaterThan(100);
    expect(askers('canonical.ts')).toEqual(['canonical-root.ts']);
    expect(askers('canonical-root.ts')).toEqual([]);
  });
});
