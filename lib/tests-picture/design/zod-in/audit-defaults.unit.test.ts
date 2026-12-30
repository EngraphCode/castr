/** A default is accepted as literal data at Zod's own `.default`, and in no other form. */

import { beforeAll, describe, expect, it } from 'vitest';

import { auditDefaults } from './audit-defaults.js';
import { hiddenIn, openTexts } from './audit-modules.js';
import { audit } from './audit.js';
import type { Finding } from './audit-source.js';

const DATA: Readonly<Record<string, string>> = {
  'a word': `z.string().default('x')`,
  'a template that fills nothing in': 'z.string().default(`x`)',
  'a number below zero': `z.number().default(-1.5)`,
  'true, and null': `z.object({ a: z.boolean().default(true), b: z.null().default(null) })`,
  'an array': `z.array(z.number()).default([1, -2])`,
  'an object with objects in it': `z.looseObject({}).default({ a: { b: [null, 'c'] }, 'd e': 1 })`,
  'data held constant': `z.array(z.string()).default(['a'] as const)`,
  'data a type is checked for': `z.array(z.string()).default([] satisfies string[])`,
  'a default in brackets': `z.string().default(('x'))`,
  'a default after other calls': `z.int().min(1).optional().default(0).describe('A page')`,
  'a default on a schema imported': `named.default('x')`,
};

const NOT_DATA: Readonly<Record<string, string>> = {
  'a computed value': `z.string().default(String(process.pid))`,
  'a function': `z.string().default(() => 'x')`,
  'what a function gives': `z.string().default((() => 'x')())`,
  'a name': `z.string().default(word)`,
  'a cast': `z.string().default('x' as string)`,
  'a template filled in': 'z.string().default(`${word}`)',
  'no value': `z.unknown().default(undefined)`,
  'infinity, written as a number': `z.number().default(1e999)`,
  'a bigint': `z.bigint().default(1n)`,
  'arguments spread': `z.string().default(...words)`,
  'an array with one name in it': `z.array(z.string()).default(['x', word])`,
  'an array spread in an array': `z.array(z.string()).default([...words])`,
  'a hole in an array': `z.array(z.unknown()).default([, 1])`,
  'an object spread in an object': `z.looseObject({}).default({ ...{ a: 1 } })`,
  'a member with a computed name': `z.looseObject({}).default({ [word]: 1 })`,
  'a member by its name alone': `z.looseObject({}).default({ word })`,
  'a member that is a getter': `z.looseObject({}).default({ get a() { return process.pid; } })`,
  'a member that is a method': `z.looseObject({}).default({ a() { return 1; } })`,
  'a prototype': `z.looseObject({}).default({ __proto__: { a: 1 } })`,
  'a prototype, quoted': `z.looseObject({}).default({ '__proto__': { a: 1 } })`,
};

const PREAMBLE = `import * as z from 'zod'; import { named } from './named.js';
const word: string = 'w'; const words: [string] = ['w']; void [named, word, words];
`;

const modules = new Map(
  [...Object.entries(DATA), ...Object.entries(NOT_DATA)].map(([name, schema], at) => [
    name,
    { file: `m${String(at)}.ts`, text: `${PREAMBLE}export const A = ${schema};` },
  ]),
);

describe('a default', () => {
  let here: Finding[] = [];
  let whole: Finding[] = [];
  beforeAll(() => {
    const audited = openTexts({
      'named.ts': `import * as z from 'zod'; export const named = z.string();`,
      ...Object.fromEntries([...modules.values()].map(({ file, text }) => [file, text])),
    });
    here = auditDefaults(audited);
    whole = audit(audited);
  }, 60_000);

  const fileOf = (name: string): string => modules.get(name)?.file ?? name;

  it.each(Object.keys(DATA))('is accepted: %s', (name) => {
    expect(hiddenIn(whole, fileOf(name))).toEqual([]);
  });

  it.each(Object.keys(NOT_DATA))('is refused: %s', (name) => {
    expect(hiddenIn(here, fileOf(name))).toEqual(['default']);
  });

  it('is refused at the place of its value', () => {
    expect(here.find(({ file }) => file.endsWith(fileOf('a computed value')))).toMatchObject({
      line: 3,
      column: 37,
    });
  });
});
