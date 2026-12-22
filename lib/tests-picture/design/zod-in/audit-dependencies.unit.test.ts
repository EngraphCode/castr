/** A schema from a module with declarations and no source is refused, by its import. */

import { beforeAll, describe, expect, it } from 'vitest';

import { auditDependencies } from './audit-dependencies.js';
import { hiddenIn, openTexts } from './audit-modules.js';
import type { Finding } from './audit-source.js';
import { audit } from './audit.js';

const DEPENDENCY = `import { z } from 'zod';
export declare function typed(t: z.ZodString): z.ZodDefault<z.ZodString>;
export declare function anySchema<T extends z.ZodType>(t: T): z.ZodType<z.output<T>>;
export declare function same<T>(t: T): T;
export declare function all(): readonly z.ZodType[];
export declare function later(): Promise<{ a: z.ZodType }>;
export declare function tagged(text: TemplateStringsArray): z.ZodString;
export declare const schema: z.ZodString;
export declare const kit: { deep: { schema: z.ZodString } };
export declare class Maker { make(): z.ZodString }
export interface Kit { make(): z.ZodString }
export declare const limit: number;
export declare function upper(text: string): string;
export declare function take(schema: z.ZodType): void;
`;

const UNSEEN: Readonly<Record<string, string>> = {
  'a call typed as a default': `import { typed } from './dep.js'; export const A = typed(z.string());`,
  'a call typed as any schema': `import { anySchema } from './dep.js'; export const A = anySchema(z.string());`,
  'a call that gives back what it takes': `import { same } from './dep.js'; export const A = same(z.string());`,
  'a call that gives many': `import { all } from './dep.js'; export const A = all()[0]!;`,
  'a call that gives one later': `import { later } from './dep.js'; export const A = (await later()).a;`,
  'a template': 'import { tagged } from "./dep.js"; export const A = tagged`x`;',
  'a schema': `import { schema } from './dep.js'; export const A = z.array(schema);`,
  'a schema held in an object': `import { kit } from './dep.js'; export const A = kit.deep.schema;`,
  'a schema through the module whole': `import * as dep from './dep.js'; export const A = dep.schema;`,
  'a class that makes one': `import { Maker } from './dep.js'; export const A = new Maker().make();`,
  'a helper handed to Zod': `import { anySchema } from './dep.js'; export const A = z.string().apply(anySchema);`,
  'a schema passed on': `export { schema } from './dep.js'; export const A = z.string();`,
  'every schema passed on': `export * from './dep.js'; export const A = z.string();`,
};

const SEEN: Readonly<Record<string, string>> = {
  'a number': `import { limit } from './dep.js'; export const A = z.string().min(limit);`,
  'a call that gives text': `import { upper } from './dep.js'; export const A = z.literal(upper('a'));`,
  'a call that takes a schema': `import { take } from './dep.js'; export const A = z.string(); take(A);`,
  'a type': `import type { Maker } from './dep.js'; export const A = z.string(); export type M = Maker;`,
  'a module of the author': `import { own } from './own.js'; export const A = own(z.string());`,
  'what Node gives': `export const A = z.string().min(process.argv.length);`,
};

const rows = [...Object.entries(UNSEEN), ...Object.entries(SEEN)];
const files = new Map(rows.map(([name], at) => [name, `m${String(at)}.ts`]));

describe('a module with no source', () => {
  let findings: Finding[] = [];
  let whole: Finding[] = [];
  beforeAll(() => {
    const audited = openTexts({
      'dep.d.ts': DEPENDENCY,
      'own.ts': `import * as z from 'zod'; export const own = (t: z.ZodString) => z.array(t);`,
      'ambient.ts': `import * as z from 'zod'; declare const said: z.ZodString; export const A = z.array(said);`,
      'by-type.ts': `import type { Kit } from './dep.js'; export const make = (kit: Kit) => kit.make();`,
      ...Object.fromEntries(
        rows.map(([name, text]) => [files.get(name), `import * as z from 'zod'; ${text}`]),
      ),
    });
    findings = auditDependencies(audited);
    whole = audit(audited);
  }, 60_000);

  const at = (name: string): string => files.get(name) ?? name;

  it.each(Object.keys(UNSEEN))('is refused, and named as imported: %s', (name) => {
    expect(hiddenIn(findings, at(name))).toEqual(['no-source']);
    const froms = findings
      .filter(({ file }) => file.endsWith(`/${at(name)}`))
      .map(({ from }) => from);
    expect(froms).toContain('./dep.js');
  });

  it.each(Object.keys(SEEN))('is no fault where it gives %s', (name) => {
    expect(hiddenIn(whole, at(name))).toEqual([]);
  });

  it('is no different from a schema only declared in the source', () => {
    expect(hiddenIn(findings, 'ambient.ts')).toEqual(['no-source']);
  });

  it('is named by its file where only a type was imported', () => {
    const from = findings.find(({ file }) => file.endsWith('/by-type.ts'))?.from;
    expect(from).toMatch(/\/dep\.d\.ts$/);
  });
});
