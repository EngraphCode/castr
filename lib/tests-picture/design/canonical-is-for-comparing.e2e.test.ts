/**
 * The canonical form is for comparing two models and never for writing one: it puts in one
 * order what its source gave in another. This reads every file that reads, edits, closes or
 * writes a model, through the compiler, and finds none that asks for the canonical form.
 */

import { fileURLToPath } from 'node:url';

import { Project } from 'ts-morph';
import { describe, expect, it } from 'vitest';

const HERE = fileURLToPath(new URL('.', import.meta.url));

describe('the canonical form of a shape', () => {
  it('is asked for by no file of the prototype that is not a test', () => {
    const project = new Project();
    project.addSourceFilesAtPaths([`${HERE}**/*.ts`, `!${HERE}**/*.test.ts`]);
    const canonical = project.getSourceFileOrThrow(`${HERE}canonical.ts`);

    expect(project.getSourceFiles().length).toBeGreaterThan(100);
    expect(canonical.getReferencingSourceFiles().map((file) => file.getBaseName())).toEqual([]);
  });
});
