/**
 * No file works on characters but the ones `characters-allowed.ts` names. The compiler's types
 * say what is text, by the counter of `strings/`, which also says what it cannot see.
 *
 * A file that is not there, planted in memory beside the others, holds one of each thing that
 * must be caught, so that a counter that stops seeing one fails here.
 */

import { readdirSync } from 'node:fs';
import { dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createCompilerHost,
  createProgram,
  createSourceFile,
  findConfigFile,
  isExportDeclaration,
  isImportDeclaration,
  isSourceFile,
  parseJsonConfigFileContent,
  readConfigFile,
  sys,
  type Program,
  type SourceFile,
} from 'typescript';
import { describe, expect, it } from 'vitest';

import { isTypeScriptSource, stringUsesIn } from '../strings/string-use.js';

import { FAULTS, GRAMMARS, JUDGES, REFUSALS } from './characters-allowed.js';

const HERE = fileURLToPath(new URL('.', import.meta.url))
  .split(sep)
  .join('/');
const PLANT = `${HERE}planted-characters.ts`;

const CAUGHT = [
  ['a template', 'keep(`a${text}`);'],
  ['an addition', `keep(text + 'a');`],
  ['an addition in place', `grown += text;`],
  ['a list joined', `keep(list.join(''));`],
  ['a loop', 'for (const one of text) keep(one);'],
  ['a spread into a list', 'keep([...text]);'],
  ['a spread into a call', 'keep(...text);'],
  ['a list made of it', 'keep(Array.from(text));'],
  ['a character', 'keep(text[0]);'],
  ['a character by a pattern', 'const [first] = text; keep(first);'],
  ['its length', 'keep(text.length);'],
  ['a method', `keep(text.startsWith('x-'));`],
  ['a value as text', 'keep(String(count));'],
  ['values as text', 'keep([count].map(String));'],
  ['a number as text', 'keep(count.toString());'],
  ['text as a number', 'keep(Number(text));'],
  ['text escaped', 'keep(encodeURIComponent(text));'],
  ['JSON written', 'keep(JSON.stringify(list));'],
  ['JSON read', 'keep(JSON.parse(text));'],
  ['a regular expression', 'keep(/a/);'],
  ['one that is made', 'keep(new RegExp(text));'],
  ['code as the name of an identifier', `keep(factory.createIdentifier('z.string()'));`],
  ['code as the name of a type', `keep(factory.createTypeReferenceNode('A | B'));`],
  ['code for the compiler to read', `keep(createSourceFile('a.ts', text, 1));`],
] as const;

/** An order or an equality of whole texts finds nothing in a text and makes none. */
const COMPARED = [
  ['an equality', `keep(text === 'a');`],
  ['an order', `keep(text < 'a');`],
  ['an order of a language', `keep(text.localeCompare('a'));`],
  ['a list in order', 'keep([...list].sort());'],
] as const;

/** What the counter cannot see, so that a change of it is noticed. */
const UNSEEN = [
  ['the characters of an object', 'keep(Object.values(text));'],
  ['a field taken by a pattern', 'const { length } = text; keep(length);'],
  ['a method not called', 'const cut = text.trim; keep(cut);'],
  ['characters as any sequence', 'const each: Iterable<string> = text; keep(each);'],
  ['a library that reads it', 'keep(load(text));'],
] as const;

const LINES = [...CAUGHT, ...COMPARED, ...UNSEEN];

const PLANTED = [
  `import { createSourceFile, factory } from 'typescript'; import { load } from 'js-yaml'; let grown = ''; export function planted(keep: (...of: unknown[]) => void, text: string, list: string[], count: number): void {`,
  ...LINES.map(([, source]) => source),
  '}',
].join('\n');

function programOf(files: readonly string[]): Program {
  const config = findConfigFile(HERE, sys.fileExists);
  if (config === undefined) {
    throw new Error('no tsconfig.json above this folder');
  }
  const { options } = parseJsonConfigFileContent(
    readConfigFile(config, sys.readFile).config,
    sys,
    dirname(config),
  );
  const host = createCompilerHost(options, true);
  return createProgram([...files, PLANT], options, {
    ...host,
    fileExists: (name) => name === PLANT || host.fileExists(name),
    getSourceFile: (name, target) =>
      name === PLANT
        ? createSourceFile(name, PLANTED, target, true)
        : host.getSourceFile(name, target),
  });
}

const FILES = readdirSync(HERE, { recursive: true, encoding: 'utf8' })
  .filter(isTypeScriptSource)
  .map((name) => name.split(sep).join('/'));
const PROGRAM = programOf(FILES.map((name) => HERE + name));

function sourceOf(path: string): SourceFile {
  const file = PROGRAM.getSourceFile(path);
  if (file === undefined) {
    throw new Error(`the compiler did not read ${path}`);
  }
  return file;
}

const USES = stringUsesIn(
  PROGRAM,
  FILES.map((name) => sourceOf(HERE + name)),
).map((use) => ({ ...use, file: use.file.slice(HERE.length) }));

/** What the counter finds in the planted file, by the line each thing stands on. */
const FOUND = new Set(stringUsesIn(PROGRAM, [sourceOf(PLANT)]).map(({ line }) => line));

function found(source: string): boolean {
  return FOUND.has(PLANTED.split('\n').indexOf(source) + 1);
}

/** The files of this folder that a file imports, or exports from. */
function importedBy(name: string): readonly string[] {
  return sourceOf(HERE + name).statements.flatMap((statement) => {
    const from =
      isImportDeclaration(statement) || isExportDeclaration(statement)
        ? statement.moduleSpecifier
        : undefined;
    const module = from && PROGRAM.getTypeChecker().getSymbolAtLocation(from)?.declarations?.[0];
    const isHere = module !== undefined && isSourceFile(module) && module.fileName.startsWith(HERE);
    return isHere ? [module.fileName.slice(HERE.length)] : [];
  });
}

/** These files and every one they lead to. */
function ledToFrom(names: readonly string[]): ReadonlySet<string> {
  const reached = new Set(names);
  for (const name of reached) {
    importedBy(name).forEach((one) => reached.add(one));
  }
  return reached;
}

describe('a file that works on characters', () => {
  it('is named with its reason, and every file so named is one', () => {
    const allowed = [GRAMMARS, REFUSALS, FAULTS, JUDGES].flatMap((one) => Object.keys(one));

    expect([...new Set(USES.map(({ file }) => file))].sort()).toEqual(allowed.sort());
  });

  it('for a fault of Castr does nothing but word one', () => {
    const others = USES.filter(({ file, basis }) => file in FAULTS && basis !== 'diagnostic');

    expect(others).toEqual([]);
  });

  it('for the tests is imported by no file of Castr', () => {
    const own = FILES.filter(
      (name) => name.startsWith('slice/') && !name.startsWith('slice/proof/'),
    );
    const castr = ledToFrom([...own, 'boundaries.ts', 'canonical.ts', 'closures.ts', 'events.ts']);

    expect(castr.size).toBeGreaterThan(100);
    expect([...castr].filter((name) => name in JUDGES)).toEqual([]);
  });
});

describe('the counter, over a planted file', () => {
  it('reads a file that compiles', () => {
    const faults = PROGRAM.getSemanticDiagnostics(sourceOf(PLANT));

    expect(faults.map(({ messageText }) => messageText)).toEqual([]);
  });

  it.each(CAUGHT)('catches %s', (_what, source) => {
    expect(found(source)).toBe(true);
  });

  it.each(COMPARED)('takes %s for a comparison', (_what, source) => {
    expect(found(source)).toBe(false);
  });

  it.each(UNSEEN)('does not see %s', (_what, source) => {
    expect(found(source)).toBe(false);
  });
});
