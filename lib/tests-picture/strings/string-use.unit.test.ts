/**
 * What counts as a use of strings, kind by kind: one fixture that counts once, and near
 * misses that do not count.
 */

import { createProgram, createSourceFile, ScriptTarget, type CompilerHost } from 'typescript';
import { describe, expect, it } from 'vitest';

import {
  isCountedFile,
  isTypeScriptSource,
  stringUsesIn,
  totalsOf,
  type StringUse,
} from './string-use.js';

/** The few globals the fixtures need, so that no library file is read. */
const GLOBALS = `
interface Array<T> { length: number; [index: number]: T; join(separator?: string): string; at(index: number): T; slice(start: number): T[]; includes(part: T): boolean; toString(): string }
interface ReadonlyArray<T> { readonly length: number; readonly [index: number]: T }
interface String { length: number; [index: number]: string; trim(): string; slice(start: number): string; includes(part: string): boolean; charAt(index: number): string; toString(): string; toLocaleString(): string; localeCompare(other: string): number }
interface RegExp { test(text: string): boolean }
interface Boolean {} interface Number { toFixed(digits: number): string; toString(): string } interface Object {} interface IArguments {}
interface Function {} interface CallableFunction {} interface NewableFunction {}
declare const JSON: { stringify(value: object): string; parse(text: string): any };
declare const String: { new (of: unknown): String; (of: unknown): string; fromCharCode(code: number): string };
declare const RegExp: { new (text: string): RegExp; (text: string): RegExp };
declare class Set<T> { constructor(of?: string | T[]) }
declare const Array: { from(value: string | number[]): string[] };
declare class Error { constructor(message?: string) }
declare class CodeBlockWriter { write(text: string): void }
declare const writer: CodeBlockWriter;
declare const other: { write(text: string): void; stringify(value: object): string; test(text: string): boolean; join(text: string): string };
declare const node: { getText(): string; getName(): string };
declare const file: { addStatements(text: string): void; addFunction(of: object): void; setFunction(of: object): void };
declare const pattern: RegExp;
interface NodeFactory { createIdentifier(text: string): object; createStringLiteral(text: string): object; createVoidZero(): object }
declare const factory: NodeFactory;
declare const factories: { createIdentifier(text: string): object };
declare function createSourceFile(name: string, text: string): object;
declare function convert(by: object): void;
declare function Number(of: unknown): number;
declare const text: string;
declare const maybe: string | undefined;
declare const either: string | string[];
declare const anything: any;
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
  return usesIn(source).map(({ kind, basis }) => (basis === 'counted' ? kind : `${kind} ${basis}`));
}

describe('one use of each kind', () => {
  it.each([
    ['S', 'a lodash string function', `import { trim } from 'lodash-es'; keep(trim(text));`],
    ['S', 'a renamed one', `import { trim as cut } from 'lodash-es'; keep(cut(text));`],
    ['S', 'lodash includes over a string', `import { includes } from 'lodash-es'; includes(text);`],
    ['S', 'a method of a string', `keep(text.trim());`],
    ['S', 'a method of a string that may be absent', `keep(maybe?.trim());`],
    ['S', 'a method of a string type parameter', `<T extends string>(of: T) => of.trim();`],
    ['S', 'a string or nothing by type parameter', `<T extends string>(of?: T) => of?.trim();`],
    ['S', 'a method a string shares with a list', `keep(either.slice(1));`],
    ['S', 'a search in a string or a list', `keep(either.includes('a'));`],
    ['I', 'an index into a string or a list', `keep(either[0]);`],
    ['I', 'a loop over a string or a list', `for (const one of either) keep(one);`],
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
    ['T diagnostic', 'a thrown template', 'throw `a${text}`;'],
    ['C diagnostic', 'an argument of an error', `keep(new Error('a' + text));`],
    ['J diagnostic', 'a message', `const message = list.join(',');`],
    [
      'Y diagnostic',
      'a function named for it',
      `function describeIt() { return JSON.stringify({}); }`,
    ],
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
      { kind: 'S', basis: 'counted', name: 'trim', file: 'fixture.ts', line: 2 },
    ]);
  });

  it('is totalled under its kind', () => {
    expect(totalsOf(usesIn('keep(`a${text}`, text.trim()); throw `a${text}`;'))).toEqual({
      ...totalsOf([]),
      S: 1,
      T: 2,
    });
  });
});

describe('a use that only the wider count holds', () => {
  it.each([
    ['S', 'a method of a string on what may be anything', `keep(anything.trim());`],
    ['I', 'a character of what may be anything', `keep(anything.charAt(0));`],
    ['S', 'a conversion by function', `keep(String(count));`],
    ['S', 'a string object', `keep(new String(count));`],
    ['S', 'a list as text', `keep(list.toString());`],
    ['S', 'a string or a list as text', `keep(either.toString());`],
    ['S', 'what may be anything as text', `keep(anything.toString());`],
    ['S', 'a number as text', `keep((1).toFixed(2));`],
    ['S', 'a character code as text', `keep(String.fromCharCode(1));`],
    ['R', 'a regular expression made by a call', `keep(RegExp('a'));`],
    ['I', 'a character taken by a pattern', `const [first] = text;`],
    ['I', 'a character taken by the pattern of a parameter', `([first]: string) => first;`],
    ['I', 'a character taken by the pattern of a loop', `for (const [first] of list) keep(first);`],
    ['I', 'a character assigned by a pattern', `let first; [first] = text;`],
    ['I', 'a set of characters', `keep(new Set(text));`],
    ['Y', 'JSON that is read', `keep(JSON.parse(text));`],
    ['I', 'the number of characters', `keep(text.length);`],
    ['S', 'a number read from text', `keep(Number(text));`],
    ['S', 'a conversion handed on by name', `convert(String);`],
    ['M', 'a name given to the compiler', `factory.createIdentifier('a');`],
    ['M', 'code given to the compiler', `createSourceFile('a.ts', text);`],
  ])('is 1 %s for %s', (kind, _what, source) => {
    expect(kindsIn(source)).toEqual([`${kind} wider`]);
  });

  it.each([
    ['a method no string has, on what may be anything', `anything.convert();`],
    ['a comparison of what may be anything', `keep(anything.localeCompare('a'));`],
    ['an element taken from a list', `const [first] = list;`],
    ['a set of a list', `keep(new Set(list));`],
    ['an assignment of text', `let copy = ''; copy = text;`],
    ['an order of two texts', `keep(text < 'a', text.localeCompare('a'));`],
    ['the length of a list', `keep(list.length);`],
    ['a number from a number', `keep(Number(count));`],
    ['the value of a string literal', `factory.createStringLiteral(text);`],
    ['a node given to the compiler', `factory.createVoidZero();`],
    ['a name given to something else', `factories.createIdentifier('a');`],
  ])('is not %s', (_what, source) => {
    expect(kindsIn(source)).toEqual([]);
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

describe('a file of the whole count', () => {
  it.each([
    'index.ts',
    'view.tsx',
    'module.mts',
    'script.cts',
    'scalar-guard.ts',
    'test-helpers/a.ts',
    'a/characterisation/b.ts',
    'a/fixtures/b.ts',
    'a/__fixtures__/b.ts',
    'a-fixtures.ts',
  ])('is source, whatever it is named: %s', (path) => {
    expect(isTypeScriptSource(path)).toBe(true);
  });

  it.each(['a.unit.test.ts', 'a.test.ts', 'a.json', 'a.js'])('is not %s', (path) => {
    expect(isTypeScriptSource(path)).toBe(false);
  });
});
