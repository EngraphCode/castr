/** Small modules written by hand for the audit's tests, held in memory beside the real Zod. */

import { fileURLToPath } from 'node:url';

import { ScriptTarget, createCompilerHost, createSourceFile } from 'typescript';
import type { CompilerHost } from 'typescript';

import { openModules } from './audit-source.js';
import type { Audited, Finding } from './audit-source.js';

/** The folder the modules seem to be in: this one, so that Zod is found from it. */
const HERE = fileURLToPath(new URL('./modules/', import.meta.url));

/** Opens modules given as text by name; a `.d.ts` is a package with no source. */
export function openTexts(texts: Readonly<Record<string, string>>): Audited {
  const held = new Map(Object.entries(texts).map(([name, text]) => [`${HERE}${name}`, text]));
  const real = createCompilerHost({});
  const host: CompilerHost = {
    ...real,
    directoryExists: (path) => `${path}/` === HERE || real.directoryExists?.(path) === true,
    fileExists: (path) => held.has(path) || real.fileExists(path),
    readFile: (path) => held.get(path) ?? real.readFile(path),
    getSourceFile: (path, options, onError) => {
      const text = held.get(path);
      const target = typeof options === 'object' ? options : ScriptTarget.ES2024;
      return text === undefined
        ? real.getSourceFile(path, options, onError)
        : createSourceFile(path, text, target);
    },
  };
  return openModules([...held.keys()], host);
}

/** The kinds of thing found in one of the modules, in the order of the alphabet. */
export function hiddenIn(findings: readonly Finding[], name: string): string[] {
  const here = findings.filter(({ file }) => file === `${HERE}${name}`);
  return [...new Set(here.map(({ hidden }) => hidden))].sort((a, b) => a.localeCompare(b));
}
