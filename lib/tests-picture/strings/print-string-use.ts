/**
 * Prints how often the source under a directory works on text, by kind.
 *
 * Run with: `pnpm strings src`
 *
 * The compiler options are the project's own: those of the nearest `tsconfig.json`. The
 * whole of that project is loaded, since its other files bring in types that the counted
 * files rely on. A type that is missing changes the count and gives no other sign, so
 * source that does not compile is refused and not counted.
 */

import { readdirSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';

import {
  createProgram,
  findConfigFile,
  flattenDiagnosticMessageText,
  parseJsonConfigFileContent,
  readConfigFile,
  sys,
  type Program,
} from 'typescript';

import { isCountedFile, stringUsesIn, totalsOf, type StringUse } from './string-use.js';

function countedFilesIn(directory: string): string[] {
  return readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .map((path) => path.split(sep).join('/'))
    .filter(isCountedFile)
    .sort((left, right) => left.localeCompare(right))
    .map((path) => join(directory, path));
}

function programWith(files: readonly string[], directory: string): Program {
  const config = findConfigFile(directory, sys.fileExists);
  if (config === undefined) {
    throw new Error(`no tsconfig.json at or above ${directory}`);
  }
  const { config: content } = readConfigFile(config, sys.readFile);
  const project = parseJsonConfigFileContent(content, sys, dirname(config), undefined, config);
  return createProgram([...new Set([...project.fileNames, ...files])], project.options);
}

function kindsOf(uses: readonly StringUse[]): string {
  const { D: _apart, ...kinds } = totalsOf(uses.map((use) => ({ ...use, diagnostic: false })));
  return Object.entries(kinds)
    .map(([kind, total]) => `${kind}${String(total)}`)
    .join(' ');
}

function report(directory: string): string {
  const paths = countedFilesIn(directory);
  if (paths.length === 0) {
    throw new Error(`no source to count in ${directory}`);
  }
  const program = programWith(paths, directory);
  const files = paths.flatMap((path) => program.getSourceFile(path) ?? []);
  const [broken] = files.flatMap((file) => [
    ...program.getSyntacticDiagnostics(file),
    ...program.getSemanticDiagnostics(file),
  ]);
  if (broken !== undefined) {
    const reason = flattenDiagnosticMessageText(broken.messageText, ' ');
    throw new Error(`${broken.file?.fileName ?? directory} does not compile: ${reason}`);
  }
  const uses = stringUsesIn(program, files);
  const counted = uses.filter(({ diagnostic }) => !diagnostic);
  const apart = uses.filter(({ diagnostic }) => diagnostic);
  const using = new Set(counted.map(({ file }) => file)).size;
  return [
    `${String(counted.length)} uses of strings in ${String(using)} of ${String(files.length)} files: ${kindsOf(counted)}`,
    `Apart from these, ${String(apart.length)} in the wording of diagnostics: ${kindsOf(apart)}`,
  ].join('\n');
}

const [directory] = process.argv.slice(2);
if (directory === undefined) {
  console.error('Say which directory to count: pnpm strings src');
  process.exitCode = 1;
} else {
  console.log(report(resolve(directory)));
}
