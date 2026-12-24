/** Each route to a default but the one proven, and each other thing the runtime hides. */

import { beforeAll, describe, expect, it } from 'vitest';

import { hiddenIn, openTexts } from './audit-modules.js';
import type { Finding } from './audit-source.js';
import { audit } from './audit.js';

/** The twenty forms a reviewer wrote to break the first draft of the audit. */
const HOSTILE: Readonly<Record<string, string>> = {
  A1: `export const A = z._default(z.string(), fn);`,
  A2: `export const A = core._default(z.ZodDefault, z.string(), fn);`,
  A3: `export const A = new z.ZodDefault({ type: 'default', innerType: z.string(), get defaultValue() { return fn(); } });`,
  A4: `const recv: any = z.string(); export const A = recv.default(fn) as z.ZodType<string>;`,
  A5: `export const A = z.string().default.call(z.string(), fn);`,
  A6: `export const A = Reflect.apply(z.string().default, z.string(), [fn]) as z.ZodType<string>;`,
  A7: `const { default: d } = z.string(); export const A = d(fn);`,
  A8: `const m: 'default' | 'prefault' = Math.random() > 2 ? 'default' : 'prefault'; export const A = z.string()[m](fn);`,
  A9: `export const A = z.string().default(String(process.pid));`,
  A10: `export const A = z.string().default(fn());`,
  A11: `const u: unknown = fn; export const A = z.unknown().default(u);`,
  A12: `export const A = z.unknown().default(fn);`,
  A13: `export const A = withDefault(z.string());`,
  A14: `export const A = withDefaultTyped(z.string());`,
  A15: `const args: [() => string] = [fn]; export const A = z.string().default(...args);`,
  A16: `const o: { v: string | (() => string) } = { v: fn }; export const A = z.string().default(o.v as string);`,
  A17: `export const A = z.string().apply((s) => s.default(fn));`,
  A18: `export const A = z.array(z.string()).default(Object.assign(() => ['x'], []) as unknown as string[]);`,
  A19: `export const A = ['a'].map(() => fn).map((f) => z.string().default(f))[0]!;`,
  A20: `export const A = z.string().clone({ type: 'string', checks: [] });`,
};

/** More routes, with what each is refused as. */
const ROUTES: Readonly<Record<string, readonly [expected: string, module: string]>> = {
  'a method taken and not called': ['default', `export const d = z.string().default;`],
  'a method bound': ['default', `export const A = z.string().default.bind(z.string())(fn);`],
  'a pattern in a parameter': [
    'default',
    `const go = ({ default: d }: z.ZodString) => d(fn); export const A = go(z.string());`,
  ],
  'a pattern with the rest': [
    'computed',
    `const { type, ...rest } = z.string(); void type; export const A = rest;`,
  ],
  'a pattern in an assignment': [
    'computed',
    `let d: (f: () => string) => z.ZodType; ({ default: d } = z.string()); export const A = d(fn);`,
  ],
  'a schema held as another type': [
    'default',
    `const s: { default(f: () => string): unknown } = z.string(); export const A: object = s.default(fn) as object;`,
  ],
  'a schema held as another type, and a computed name': [
    'computed',
    `const s: { default(f: () => string): z.ZodType } = z.string(); const k: 'default' = 'default'; export const A = s[k](fn);`,
  ],
  'a literal in square brackets': ['computed', `export const A = z.string()['default'](fn);`],
  'a function of Zod, in square brackets': [
    'computed',
    `export const A = z['_default'](z.string(), fn);`,
  ],
  'a function of Zod by another name': [
    'default',
    `import { _default as given } from 'zod/mini'; export const A = given(z.string(), fn);`,
  ],
  'a function of Zod through another module': [
    'default',
    `import { given } from './again.js'; export const A = given(z.string(), fn);`,
  ],
  'a function of Zod by a pattern': [
    'default',
    `const { _default: given } = z; export const A = given(z.string(), fn);`,
  ],
  'Zod by another name': [
    'default',
    `const c = z.core; export const A = c._default(z.ZodDefault, z.string(), fn);`,
  ],
  'Zod handed on whole': ['computed', `export const all = Object.values(z);`],
  'a class of Zod, made by hand': [
    'by-hand',
    `export const A = new z.ZodString({ type: 'string' });`,
  ],
  'a class made with Zod': [
    'by-hand',
    `export const Own = z.core.$constructor('Own', () => undefined);`,
  ],
  'a definition through a function of Zod': [
    'by-hand',
    `const s = z.string(); export const A = z.core.clone(s, s.def);`,
  ],
  'a schema changed in place': [
    'by-hand',
    `const s = z.string(); s._zod.def = { type: 'string' }; export const A = s;`,
  ],
  'a member listed': ['computed', `export const A = Object.entries(z.string());`],
  'a schema behind a proxy': ['computed', `export const A = new Proxy(z.string(), {});`],
  'code run from text': ['computed', `eval('1'); export const A = z.string();`],
  'a class that has a default of its own': [
    'default',
    `class Own { default(f: () => string) { return f(); } } export const A = new Own().default(fn);`,
  ],
  'a cast from unknown': [
    'untyped',
    `const u: unknown = z.string(); export const A = u as z.ZodString;`,
  ],
  'a cast away from a schema': [
    'untyped',
    `const go = z.string() as unknown as Record<string, (f: () => string) => z.ZodType>; export const A = go['default']!(fn);`,
  ],
  'unknown, told by a test': [
    'untyped',
    `const u: unknown = globalThis; if (u instanceof z.ZodString) { console.log(u.min(1)); } export const A = z.string();`,
  ],
  'a module that is not found': [
    'untyped',
    `import { lost } from 'not-there'; export const A = z.array(lost);`,
  ],
  'an untyped value held in an object': [
    'untyped',
    `const lost: any = z.string(); export const all: { a: unknown } = { a: lost }; export const A = z.string();`,
  ],
  'unknown, told and kept': [
    'untyped',
    `const kept: z.ZodType[] = []; const keep = (u: unknown) => { if (u instanceof z.ZodType) { kept.push(u); } }; keep(1); export const A = z.string();`,
  ],
  'an export of no type': ['untyped', `export const A: unknown = z.string();`],
  'a prefault, of data too': ['prefault', `export const A = z.string().prefault('x');`],
  'a prefault by a function': ['prefault', `export const A = z.prefault(z.string(), fn);`],
  'a brand': ['brand', `export const A = z.string().brand<'A'>();`],
  'a brand under other calls': [
    'brand',
    `export const A = z.object({ a: z.string().min(1).brand('A').optional() });`,
  ],
  'a parser put in': ['own-code', `export const A = z.withParser(z.string(), () => 'x');`],
  'a parser put in, by a name imported': [
    'own-code',
    `import { withParser as put } from 'zod/mini'; export const A = put(z.string(), () => 'x');`,
  ],
  'a format tested by a function, behind a pattern': [
    'own-code',
    `export const A = z.stringFormat('mine', (x) => x === 'q', { pattern: /^m/ });`,
  ],
  'a format tested by a function with a name': [
    'own-code',
    `import { stringFormat } from 'zod'; const test = (x: string) => x === 'q'; export const A = stringFormat('mine', test);`,
  ],
  'a format taken by a pattern': [
    'own-code',
    `const { stringFormat: f } = z; export const A = f('mine', (x) => x === 'q');`,
  ],
  'a format whose arguments are spread': [
    'own-code',
    `const args: [string, (x: string) => boolean] = ['mine', () => true]; export const A = z.stringFormat(...args);`,
  ],
  'a message function': ['message-function', `export const A = z.string({ error: () => 'no' });`],
  'a message function on a check': [
    'message-function',
    `export const A = z.string().min(1, { error: fn });`,
  ],
  'a message function held by name': [
    'message-function',
    `const params = { error: fn }; export const A = z.string(params);`,
  ],
  'a message that may be a function': [
    'message-function',
    `const params: { error?: string | (() => string) } = {}; export const A = z.string(params);`,
  ],
  'a condition on a check': [
    'when',
    `export const A = z.string().refine((x) => x.length > 1, { when: () => true });`,
  ],
  'a condition, and a message function': [
    'message-function,when',
    `export const A = z.string().refine((x) => x !== '', { when: () => true, error: fn });`,
  ],
};

/** Modules with nothing to hide, each near to something refused. */
const PLAIN: Readonly<Record<string, string>> = {
  'a message': `export const A = z.string('no').min(1, 'short').max(3, { error: 'long' });`,
  'keys named as the routes are': `export const A = z.object({ default: z.string(), prefault: z.string(), brand: z.string(), error: z.string(), when: z.string(), clone: z.string() }); export const B = A.shape.default;`,
  'a default in a type': `export const A: z.ZodDefault<z.ZodString> = z.string().default('x');`,
  'a module with a default export': `import named, * as all from './named.js'; export const A = z.array(named); export const B = all.default.optional(); export default A;`,
  'a schema made by a helper': `const list = <T extends z.ZodType>(of: T) => z.array(of); export const A = list(z.string());`,
  'a schema that holds itself': `export const A = z.object({ get next() { return A.optional(); } });`,
  'a schema cloned as it is': `export const A = z.string().clone();`,
  'schemas by name in a record': `const by = { a: z.string(), b: z.number() }; const k: 'a' | 'b' = 'a'; export const A = by[k];`,
  'a schema that is used': `export const A = z.string(); export function read(text: string): string { const raw: unknown = JSON.parse(text); return A.parse(raw); } export const B = (text: string) => A.safeParse(JSON.parse(text));`,
  'a guard on data': `export const A = z.string(); export const is = (x: unknown): x is string => typeof x === 'string' && x !== ''; export const has = (x: unknown) => typeof x === 'object' && x !== null && 'a' in x;`,
  'data read, and handed on as unknown': `export const A = z.string(); export function read(text: string): unknown { let raw: unknown; raw = JSON.parse(text); return raw ?? JSON.parse(text); }`,
  'a guard that asks whether a schema is known': `export const A = z.string(); const all: readonly z.ZodType[] = [A]; export const is = (x: unknown): x is z.ZodType => x instanceof z.ZodType && all.includes(x);`,
  'a member of an object a schema describes': `export const A = z.looseObject({ a: z.string() }); const read = A.parse({}); const key: string = 'a'; export const has = read[key] !== undefined;`,
  'a format tested by a pattern': `export const A = z.stringFormat('mine', /^m/);`,
  'an object that is not a schema': `const tokens = { colour: { default: 'red' } }; export const A = z.literal(tokens.colour.default);`,
  'an error of Zod': `export const A = z.string(); export const fail = () => new z.ZodError([]);`,
};

const PREAMBLE = `import * as z from 'zod'; import * as core from 'zod/v4/core';
import { withDefault, withDefaultTyped } from './dep.js'; const fn = (): string => String(Math.random());
`;

const rows = [
  ...Object.entries(HOSTILE),
  ...Object.entries(ROUTES).map(([name, [, text]]) => [name, text] as const),
  ...Object.entries(PLAIN),
];
const files = new Map(rows.map(([name], at) => [name, `m${String(at)}.ts`]));

describe('the routes to what a schema hides', () => {
  let findings: Finding[] = [];
  beforeAll(() => {
    findings = audit(
      openTexts({
        'dep.d.ts': `import { z } from 'zod'; export declare function withDefault<T extends z.ZodType>(t: T): z.ZodType<z.output<T>>; export declare function withDefaultTyped(t: z.ZodString): z.ZodDefault<z.ZodString>;`,
        'again.ts': `export { _default as given } from 'zod';`,
        'named.ts': `import * as z from 'zod'; export default z.string();`,
        ...Object.fromEntries(rows.map(([name, text]) => [files.get(name), PREAMBLE + text])),
      }),
    );
  }, 60_000);

  const kinds = (name: string): string[] => hiddenIn(findings, files.get(name) ?? name);

  it.each(Object.keys(HOSTILE))('refuses the hostile form %s', (name) => {
    expect(kinds(name)).not.toEqual([]);
  });

  it.each(Object.entries(ROUTES))('refuses %s', (name, [expected]) => {
    expect(kinds(name)).toEqual(expect.arrayContaining(expected.split(',')));
  });

  it.each(Object.keys(PLAIN))('finds nothing in %s', (name) => {
    expect(findings.filter(({ file }) => file.endsWith(`/${files.get(name) ?? ''}`))).toEqual([]);
  });
});
