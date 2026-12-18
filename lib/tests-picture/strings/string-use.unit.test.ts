/**
 * What counts as a use of strings, kind by kind: one fixture that counts once, and near
 * misses that do not count.
 */

import { createProgram, createSourceFile, ScriptTarget, type CompilerHost } from 'typescript';
import { describe, expect, it } from 'vitest';

import { isCountedFile, stringUsesIn, totalsOf, type StringUse } from './string-use.js';

/** The few globals the fixtures need, so that no library file is read. */
const GLOBALS = `
interface Array<T> { length: number; [index: number]: T; join(separator?: string): string; at(index: number): T }
interface ReadonlyArray<T> { readonly length: number; readonly [index: number]: T }
interface String { length: number; [index: number]: string; trim(): string; charAt(index: number): string; toString(): string }
interface RegExp { test(text: string): boolean }
interface Boolean {} interface Number {} interface Object {} interface IArguments {}
interface Function {} interface CallableFunction {} interface NewableFunction {}
declare const JSON: { stringify(value: object): string };
declare const Array: { from(value: string | number[]): string[] };
declare class Error { constructor(message?: string) }
declare class CodeBlockWriter { write(text: string): void }
declare const writer: CodeBlockWriter;
declare const other: { write(text: string): void; stringify(value: object): string; test(text: string): boolean; join(text: string): string };
declare const node: { getText(): string; getName(): string };
declare const file: { addStatements(text: string): void; addFunction(of: object): void; setFunction(of: object): void };
declare const pattern: RegExp;
declare const text: string;
declare const maybe: string | undefined;
declare const count: number;
declare const list: string[];
declare function keep(...values: unknown[]): void;
`;

function usesIn(source: string): StringUse[] {
  const files = new Map(
    Object.entries({ 'globals.d.ts': GLOBALS, 'fixture.ts': source }).map(([name, text]) => [
      name,
      createSourceFile(name, text, ScriptTarget.ES2022, true),
    ]),
  );
  const host: CompilerHost = {
    getSourceFile: (name) => files.get(name),
    getDefaultLibFileName: () => 'globals.d.ts',
    writeFile: () => undefined,
    getCurrentDirectory: () => '',
    getCanonicalFileName: (name) => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: (name) => files.has(name),
    readFile: () => undefined,
  };
  const program = createProgram([...files.keys()], { noLib: true, strict: true, types: [] }, host);
  const fixture = program.getSourceFile('fixture.ts');
  return fixture === undefined ? [] : stringUsesIn(program, [fixture]);
}

function kindsIn(source: string): string[] {
  return usesIn(source).map(({ kind, diagnostic }) => (diagnostic ? `${kind} apart` : kind));
}

describe('one use of each kind', () => {
  it.each([
    ['S', 'a lodash string function', `import { trim } from 'lodash-es'; keep(trim(text));`],
    ['S', 'a renamed one', `import { trim as cut } from 'lodash-es'; keep(cut(text));`],
    ['S', 'lodash includes over a string', `import { includes } from 'lodash-es'; includes(text);`],
    ['S', 'a method of a string', `keep(text.trim());`],
    ['S', 'a method of a string that may be absent', `keep(maybe?.trim());`],
    ['S', 'a method of a string type parameter', `<T extends string>(of: T) => of.trim();`],
    ['I', 'a character by index', `keep(text[0]);`],
    ['I', 'a character by method', `keep(text.charAt(0));`],
    ['I', 'a loop over characters', `for (const one of text) keep(one);`],
    ['I', 'a spread of characters', `keep([...text]);`],
    ['I', 'an array of characters', `keep(Array.from(text));`],
    ['J', 'an array joined', `keep(list.join(','));`],
    ['J', 'an array joined by lodash', `import { join } from 'lodash-es'; keep(join(list));`],
    ['R', 'a regular expression', `keep(/a/);`],
    ['R', 'one that is constructed', `keep(new RegExp('a'));`],
    ['R', 'one that is tested', `keep(pattern.test(text));`],
    ['T', 'a template with a substitution', 'keep(`a${text}`);'],
    ['C', 'a concatenation', `keep(text + 'a');`],
    ['C', 'a chain of concatenations', `keep(text + 'a' + text);`],
    ['W', 'a write to a code block writer', `writer.write('a');`],
    ['M', 'statements given as text', `file.addStatements('a');`],
    ['M', 'a text property of an added node', `file.addFunction({ returnType: 'a' });`],
    ['G', 'the text of a node', `keep(node.getText());`],
    ['Y', 'a value written as JSON', `keep(JSON.stringify({}));`],
  ])('counts 1 %s for %s', (kind, _what, source) => {
    expect(kindsIn(source)).toEqual([kind]);
  });
});

describe('a near miss', () => {
  it.each([
    ['S', 'a function that is not from lodash', `import { trim } from './own.js'; trim(text);`],
    ['S', 'a lodash function not of strings', `import { map } from 'lodash-es'; map(text);`],
    ['S', 'lodash includes over a list', `import { includes } from 'lodash-es'; includes(list);`],
    ['S', 'a conversion to a string', `keep(text.toString());`],
    ['I', 'an element of a list', `keep(list[0], list.at(0));`],
    ['I', 'a loop over a list', `for (const one of list) keep(one, ...list);`],
    ['I', 'an array of numbers', `keep(Array.from([1]));`],
    ['J', 'a join of something else', `keep(other.join('a'));`],
    ['R', 'a test that is not of a regular expression', `keep(other.test('a'));`],
    ['T', 'a template with no substitution', 'keep(`a`);'],
    ['C', 'an addition of numbers', `keep(count + 1);`],
    ['W', 'a write to something else', `other.write('a');`],
    ['M', 'a text property of nothing added', `file.setFunction({ returnType: 'a' });`],
    ['M', 'another property of an added node', `file.addFunction({ name: 'a' });`],
    ['G', 'the name of a node', `keep(node.getName());`],
    ['Y', 'another stringify', `keep(other.stringify({}));`],
  ])('counts no %s for %s', (_kind, _what, source) => {
    expect(kindsIn(source)).toEqual([]);
  });
});

describe('a use inside a diagnostic', () => {
  it.each([
    ['T apart', 'a thrown template', 'throw `a${text}`;'],
    ['C apart', 'an argument of an error', `keep(new Error('a' + text));`],
    ['J apart', 'a message', `const message = list.join(',');`],
    ['Y apart', 'a function named for it', `function describeIt() { return JSON.stringify({}); }`],
    [
      'T',
      'a function within one named for it',
      'function fail() { function a() { keep(`${text}`); } }',
    ],
    ['S', 'a kind that is never set apart', `const message = text.trim();`],
  ])('is %s for %s', (kind, _what, source) => {
    expect(kindsIn(source)).toEqual([kind]);
  });
});

describe('a use', () => {
  it('says what it is and where', () => {
    expect(usesIn(`keep(1);\nkeep(text.trim());`)).toEqual([
      { kind: 'S', diagnostic: false, name: 'trim', file: 'fixture.ts', line: 2 },
    ]);
  });

  it('is counted under its kind, or as D where it is set apart', () => {
    expect(totalsOf(usesIn('keep(`a${text}`, text.trim()); throw `a${text}`;'))).toEqual({
      ...totalsOf([]),
      S: 1,
      T: 1,
      D: 1,
    });
  });
});

describe('a counted file', () => {
  it.each(['index.ts', 'parsers/zod/index.ts'])('is source: %s', (path) => {
    expect(isCountedFile(path)).toBe(true);
  });

  it.each([
    'a.unit.test.ts',
    'a.json',
    'test-helpers/a.ts',
    'a/characterisation/b.ts',
    'characterisation/b.ts',
    'a/fixtures/b.ts',
    'a/__fixtures__/b.ts',
    'a-fixtures.ts',
    'scalar-guard.ts',
  ])('is not %s', (path) => {
    expect(isCountedFile(path)).toBe(false);
  });
});
