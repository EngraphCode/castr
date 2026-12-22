/**
 * Two proofs the compiler makes: the kinds of the prototype are closed, and the members
 * of an equivalence set are one value.
 *
 * Each compiles a small program against the prototype's types, in memory, and reads the
 * compiler's verdict. Each also shows the verdict has teeth: a function that misses one
 * kind does not compile, and two values that only look alike are not one type. The
 * prototype's source files are read from the repository, so this is an end-to-end test.
 */

import { fileURLToPath } from 'node:url';

import { Project, type TypeAliasDeclaration } from 'ts-morph';
import { describe, it, expect } from 'vitest';

import { addTypeFiles } from './type-files.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));

/**
 * The prototype's types, every one exported in memory, so that a program can name a type
 * its own file keeps to itself.
 */
function prototype(): Project {
  const project = new Project({
    compilerOptions: { strict: true, noImplicitReturns: true, noEmit: true },
  });
  for (const alias of addTypeFiles(project).flatMap((file) => file.getTypeAliases())) {
    alias.setIsExported(true);
  }
  return project;
}

const PROTOTYPE = prototype();

/** Compiles a program beside the prototype and counts what the compiler objects to in it. */
function objections(source: string): number {
  const file = PROTOTYPE.createSourceFile(`${HERE}in-memory-program.ts`, source, {
    overwrite: true,
  });
  return file.getPreEmitDiagnostics().length;
}

interface ClosedSet {
  readonly union: string;
  readonly from: string;
  readonly by: string;
  readonly kinds: readonly string[];
}

/** The literals one property has over the members of a union, read by the compiler. */
function literalsOf(alias: TypeAliasDeclaration, by: string): readonly string[] {
  const found = alias
    .getType()
    .getUnionTypes()
    .map((member) => member.getProperty(by)?.getTypeAtLocation(alias))
    .flatMap((type) => (type?.isUnion() === true ? type.getUnionTypes() : [type]))
    .flatMap((type) => (type?.isStringLiteral() === true ? [String(type.getLiteralValue())] : []));
  return [...new Set(found)];
}

/** A union of objects told apart by a property all its members have, if a type is one. */
function closedSet(alias: TypeAliasDeclaration): readonly ClosedSet[] {
  const type = alias.getType();
  const members = type.isUnion() ? type.getUnionTypes() : [];
  if (members.length === 0 || !members.every((one) => one.isObject() || one.isIntersection())) {
    return [];
  }
  const union = alias.getName();
  const from = alias.getSourceFile().getFilePath().replace(HERE, './').replace('.ts', '.js');
  return type
    .getProperties()
    .map((property) => property.getName())
    .map((by) => ({ union, from, by, kinds: literalsOf(alias, by) }))
    .filter(({ kinds }) => kinds.length > 0)
    .slice(0, 1);
}

function exhaustive({ union, from, by }: ClosedSet, kinds: readonly string[]): string {
  const cases = kinds.map((kind) => `    case '${kind}': return '${kind}';`).join('\n');
  return [
    `import type { ${union} } from '${from}';`,
    `export function nameOf(value: ${union}): string {`,
    `  switch (value.${by}) {`,
    cases,
    '  }',
    '}',
  ].join('\n');
}

const CLOSED_SETS = PROTOTYPE.getSourceFiles()
  .flatMap((file) => file.getTypeAliases())
  .flatMap((alias) => closedSet(alias));

describe('the kinds of the prototype are closed', () => {
  it.each(['Shape', 'Step', 'Constant', 'Part'])('%s is among the unions found', (union) => {
    const found = CLOSED_SETS.find((set) => set.union === union);

    expect(found?.kinds.length).toBeGreaterThan(3);
  });

  it.each(CLOSED_SETS)('$from: a function over every kind of $union compiles', (set) => {
    expect(objections(exhaustive(set, set.kinds))).toBe(0);
  });

  it.each(CLOSED_SETS)('$from: a function that misses any one kind of $union does not', (set) => {
    const compiled = set.kinds.filter(
      (missing) =>
        objections(
          exhaustive(
            set,
            set.kinds.filter((kind) => kind !== missing),
          ),
        ) === 0,
    );

    expect(compiled).toEqual([]);
  });
});

const SAME = [
  'type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;',
  "import type { Shape } from './model.js';",
].join('\n');

function oneValue(left: string, right: string): string {
  return [
    SAME,
    `const left = ${left} as const satisfies Shape;`,
    `const right = ${right} as const satisfies Shape;`,
    'export const same: Same<typeof left, typeof right> = true;',
  ].join('\n');
}

describe('the members of an equivalence set are one value', () => {
  it('a string or null, however its source wrote the choice', () => {
    // `type: ["string", "null"]`, `anyOf` of the two, and a nullable Zod string.
    const value = "{ kind: 'by-kind', kinds: { string: 'any', null: 'any' } }";

    expect(objections(oneValue(value, value))).toBe(0);
  });

  it('one stated value, whether written as a constant, an enumeration of one or a literal', () => {
    const value = "{ kind: 'values', values: [{ kind: 'string', value: 'a' }] }";

    expect(objections(oneValue(value, value))).toBe(0);
  });

  it('every value, written as `true` or as `{}`', () => {
    expect(objections(oneValue("{ kind: 'every' }", "{ kind: 'every' }"))).toBe(0);
  });

  it('is not what an object that states no policy and the same object closed are', () => {
    const unstated = "{ kind: 'by-kind', kinds: { object: { rest: 'unstated' } } }";
    const closed = "{ kind: 'by-kind', kinds: { object: { rest: { kind: 'none' } } } }";

    expect(objections(oneValue(unstated, closed))).toBeGreaterThan(0);
  });

  it('is not what a value of the wrong form is, which is no shape at all', () => {
    expect(objections(oneValue("{ kind: 'sometimes' }", "{ kind: 'sometimes' }"))).toBeGreaterThan(
      0,
    );
  });
});

/** A shape or a status, as a program that holds it: what the compiler objects to in it. */
function objectionsTo(type: 'Shape' | 'Status' | 'Operation' | 'Api', value: string): number {
  const from = type === 'Shape' || type === 'Status' ? './model.js' : './boundary.js';
  return objections(
    `import type { ${type} } from '${from}';\nexport const it: ${type} = ${value};`,
  );
}

const TEXT = "{ kind: 'by-kind', kinds: { string: 'any' } }";
const TITLED = `{ kind: 'said', said: { title: 'a' }, of: ${TEXT} }`;

describe('a value with no meaning cannot be written down', () => {
  it.each([100, 200, 599])('but the status %d can', (code) => {
    expect(objectionsTo('Status', `{ status: 'code', code: ${String(code)} }`)).toBe(0);
  });

  it.each([-2.5, 0, 99, 200.5, 600])('the status %d', (code) => {
    expect(objectionsTo('Status', `{ status: 'code', code: ${String(code)} }`)).toBeGreaterThan(0);
  });
});

describe('a second form of a shape cannot be written down', () => {
  it.each([
    ['no value', "{ kind: 'none' }"],
    ['a kind', TEXT],
    ['a listed value', "{ kind: 'values', values: [{ kind: 'null' }] }"],
    ['a choice', `{ kind: 'some', of: [${TEXT}] }`],
    ['a shape of which something is said', TITLED],
    [
      'something said of a default',
      `{ kind: 'said', said: { title: 'a' }, of: { kind: 'absent-becomes', of: ${TEXT}, value: { kind: 'null' }, checked: true } }`,
    ],
  ])('but the first can: %s', (_what, shape) => {
    expect(objectionsTo('Shape', shape)).toBe(0);
  });

  it.each([
    ['no value, as no kind', "{ kind: 'by-kind', kinds: {} }"],
    ['no value, as no listed value', "{ kind: 'values', values: [] }"],
    ['no value, as any of no shapes', "{ kind: 'some', of: [] }"],
    ['no value, as one of no shapes', "{ kind: 'one', of: [] }"],
    ['no value, as the first of no shapes', "{ kind: 'first', of: [] }"],
    ['every value, as all of no shapes', "{ kind: 'all', of: [] }"],
    ['a thing said of what something is said of', `{ kind: 'said', said: {}, of: ${TITLED} }`],
    [
      'a thing said under a default',
      `{ kind: 'absent-becomes', of: ${TITLED}, value: { kind: 'null' }, checked: true }`,
    ],
  ])('%s', (_what, shape) => {
    expect(objectionsTo('Shape', shape)).toBeGreaterThan(0);
  });
});
