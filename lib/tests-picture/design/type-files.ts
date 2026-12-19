/**
 * The files that hold the prototype's types: every file under `types/`, found by reading
 * the folder, `root.ts`, and `part-fault.ts`, `definition-fault.ts` and `value-fault.ts`, whose
 * values are no part of a model.
 *
 * Nobody lists them, so a type in a new file is seen by every check that reads them. Two
 * files may not declare one name, because the checks name a type by its name alone and
 * one would hide the other.
 */

import { fileURLToPath } from 'node:url';

import type { Project, SourceFile } from 'ts-morph';

const HERE = fileURLToPath(new URL('.', import.meta.url));

/**
 * Adds every file that holds the prototype's types to a project.
 */
export function addTypeFiles(project: Project): readonly SourceFile[] {
  const files = project.addSourceFilesAtPaths([
    `${HERE}types/**/*.ts`,
    `${HERE}root.ts`,
    `${HERE}part-fault.ts`,
    `${HERE}definition-fault.ts`,
    `${HERE}value-fault.ts`,
  ]);
  const seen = new Set<string>();
  for (const declared of files.flatMap((file) => [
    ...file.getInterfaces(),
    ...file.getTypeAliases(),
  ])) {
    const name = declared.getName();
    if (seen.has(name)) {
      throw new Error(`two declarations of the prototype's types are named ${name}`);
    }
    seen.add(name);
  }
  return files;
}
