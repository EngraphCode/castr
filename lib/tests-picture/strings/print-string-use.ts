/**
 * Prints how often the source under a directory works on text, by kind.
 *
 * Run with: `pnpm strings src`, or `pnpm strings --all src`
 *
 * Without `--all` it counts what the first count of Castr held, so that the two can be
 * compared, and prints apart the uses that are named as if they word a diagnostic. With
 * `--all` it counts every use it can see, in every TypeScript file but a `.test.ts` one,
 * and prints one total, which is the one to hold at zero.
 *
 * The directory must lie inside the one the command is run in, links followed.
 *
 * The compiler options are the project's own: those of the nearest `tsconfig.json`. The
 * whole of that project is loaded, since its other files bring in types that the counted
 * files rely on. A type that is missing changes the count and gives no other sign, so a
 * project with any error is refused and not counted. Its own declaration files are
 * checked too, whatever the project says; those of its packages are not.
 */

import { readdirSync, realpathSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { parseArgs } from 'node:util';

import {
  createProgram,
  findConfigFile,
  flattenDiagnosticMessageText,
  parseJsonConfigFileContent,
  readConfigFile,
  sys,
  type Diagnostic,
  type Program,
} from 'typescript';

import {
  isCountedFile,
  isTypeScriptSource,
  stringUsesIn,
  totalsOf,
  type StringUse,
} from './string-use.js';

/** The real path of a folder given on the command line, which may not lie outside this one. */
function folderInside(directory: string): string {
  const base = realpathSync(process.cwd());
  const folder = realpathSync(directory);
  if (!folder.startsWith(base + sep)) {
    throw new Error(`${folder} is not inside ${base}`);
  }
  return folder;
}

function countedFilesIn(directory: string, all: boolean): string[] {
  return readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .map((path) => path.split(sep).join('/'))
    .filter(all ? isTypeScriptSource : isCountedFile)
    .sort((left, right) => left.localeCompare(right))
    .map((path) => join(directory, path));
}

function refuseErrors(errors: readonly Diagnostic[], project: string): void {
  const [first] = errors;
  if (first !== undefined) {
    const reason = flattenDiagnosticMessageText(first.messageText, ' ');
    throw new Error(`${first.file?.fileName ?? project} does not compile: ${reason}`);
  }
}

/** The whole project around a directory, with the files given, and with no error in it. */
function programWith(files: readonly string[], directory: string): Program {
  const config = findConfigFile(directory, sys.fileExists);
  if (config === undefined) {
    throw new Error(`no tsconfig.json at or above ${directory}`);
  }
  const { config: content, error } = readConfigFile(config, sys.readFile);
  refuseErrors(error === undefined ? [] : [error], config);
  const project = parseJsonConfigFileContent(content, sys, dirname(config), undefined, config);
  refuseErrors(project.errors, config);
  const program = createProgram([...new Set([...project.fileNames, ...files])], {
    ...project.options,
    skipLibCheck: false,
  });
  refuseErrors([...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics()], config);
  for (const file of program.getSourceFiles()) {
    if (!file.fileName.includes('/node_modules/')) {
      refuseErrors(
        [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)],
        config,
      );
    }
  }
  return program;
}

function kindsOf(uses: readonly StringUse[]): string {
  return Object.entries(totalsOf(uses))
    .map(([kind, total]) => `${kind}${String(total)}`)
    .join(' ');
}

function report(directory: string, all: boolean): string {
  const paths = countedFilesIn(directory, all);
  if (paths.length === 0) {
    throw new Error(`no source to count in ${directory}`);
  }
  const program = programWith(paths, directory);
  const files = paths.flatMap((path) => program.getSourceFile(path) ?? []);
  const uses = stringUsesIn(program, files);
  const counted = uses.filter(({ basis }) => all || basis === 'counted');
  const using = new Set(counted.map(({ file }) => file)).size;
  const total = `${String(counted.length)} uses of strings in ${String(using)} of ${String(files.length)} files: ${kindsOf(counted)}`;
  if (all) {
    return total;
  }
  const apart = uses.filter(({ basis }) => basis === 'diagnostic');
  return `${total}\nApart from these, ${String(apart.length)} in the wording of diagnostics: ${kindsOf(apart)}`;
}

const { values, positionals } = parseArgs({
  options: { all: { type: 'boolean', default: false } },
  allowPositionals: true,
});
const [directory, ...others] = positionals;
if (directory === undefined || others.length > 0) {
  console.error('Say which one directory to count: pnpm strings src');
  process.exitCode = 1;
} else {
  console.log(report(folderInside(directory), values.all));
}
