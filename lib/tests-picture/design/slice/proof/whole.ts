/**
 * A whole document's Zod module and types module, compiled together and compared at every
 * address that the raw document gives.
 *
 * Two readings are made of each address, and neither rests on the other:
 *
 * - the compiler's own verdicts: each type is assignable to the other, and they are one type;
 * - a walk of both types, which lists every key with whether it is optional, and every `any`.
 *
 * The declarations are written too, because a type too large to write fails there and nowhere
 * else. A module may be put in another's place, so that a test can see each reading fail.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  SymbolFlags,
  SyntaxKind,
  TypeFlags,
  TypeFormatFlags,
  createCompilerHost,
  createProgram,
  factory,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
  isPropertyAssignment,
  isPropertySignature,
  isInterfaceDeclaration,
  isStringLiteral,
  isNumericLiteral,
  isVariableDeclaration,
  isIdentifier,
} from 'typescript';
import type {
  Diagnostic,
  Node,
  Program,
  Type,
  TypeChecker,
  TypeNode,
  CompilerHost,
  CompilerOptions,
  SourceFile,
} from 'typescript';

import { exportedInterface, identifier, print, property } from '../tree.js';
import { typeAt } from '../write/types/members.js';

/** The keys that lead to a schema in the Zod module. */
export type Address = readonly string[];

/** What the raw document says there is to compare. */
export interface Expected {
  readonly addresses: readonly Address[];
  /** The statuses each operation with a name answers with, by that name. */
  readonly statuses: ReadonlyMap<string, readonly string[]>;
}

/** An address at which the two modules differ, with both types. */
interface Mismatch {
  readonly address: string;
  readonly zod: string;
  readonly types: string;
}

/** What one comparison found. Each list is empty where the modules agree. */
export interface Compared {
  readonly mismatches: readonly Mismatch[];
  /** The addresses whose keys, or whose optional keys, are not the same. */
  readonly keys: readonly string[];
  /** Every place inside either type that is `any`. */
  readonly anys: readonly string[];
  /** The operations whose statuses are not the numbers the document gives. */
  readonly statuses: readonly string[];
}

/** The text at which the compiler objects, and the number of its objection. */
export interface Objection {
  readonly code: number;
  readonly at: string;
  readonly says: string;
}

//#region folders

const TEMPORARY = join(import.meta.dirname, '../../../.tmp');

/** Writes files into a new folder, which the caller removes. */
export function folderWith(files: Readonly<Record<string, string>>): string {
  mkdirSync(TEMPORARY, { recursive: true });
  const folder = mkdtempSync(join(TEMPORARY, 'whole-'));
  for (const [name, text] of Object.entries(files)) {
    const file = join(folder, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return folder;
}

export function removeFolder(folder: string): void {
  if (folder !== '') {
    rmSync(folder, { recursive: true, force: true });
  }
}

//#endregion
//#region the program that compares

/**
 * Puts the types module under the addresses of the Zod module. A parameter or a header that
 * may be left out is compared by what it is when given, as the Zod module says no more.
 */
const COMPARE = `
import type * as z from 'zod';
import type * as schemas from './schemas.js';
import type * as types from './types.js';

type Given<T> = { [K in keyof T]-?: T[K] };
type Operations = types.operations;

interface Zod {
  components: typeof schemas.components;
  operations: typeof schemas.operations;
  parameters: typeof schemas.parameters;
  bodies: typeof schemas.bodies;
  responses: typeof schemas.responses;
  headers: typeof schemas.headers;
}
type At<O, K extends PropertyKey> = O extends { [P in K]: infer V } ? V : never;
interface Parts<O> {
  parameters: {
    [L in keyof At<O, 'parameters'>]-?: Given<NonNullable<At<O, 'parameters'>[L]>>;
  };
  bodies: O extends { requestBody?: { content: infer C } } ? C : never;
  responses: {
    [S in keyof At<O, 'responses'>]: At<O, 'responses'>[S] extends { content: infer C } ? C : never;
  };
  headers: {
    [S in keyof At<O, 'responses'>]: At<O, 'responses'>[S] extends { headers: infer H }
      ? Given<H>
      : never;
  };
}
/** One part of every operation, by its path and then its method. */
type ByPlace<K extends keyof Parts<unknown>> = {
  [P in keyof types.paths]: {
    [M in Exclude<keyof types.paths[P], 'parameters'>]: Parts<types.paths[P][M]>[K];
  };
};
interface Types {
  components: types.components['schemas'];
  operations: { [O in keyof Operations]: Parts<Operations[O]> };
  parameters: ByPlace<'parameters'>;
  bodies: ByPlace<'bodies'>;
  responses: ByPlace<'responses'>;
  headers: ByPlace<'headers'>;
}

type Assignable<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AllTrue<T> = T extends readonly true[] ? true : false;
type IsAny<T> = 0 extends 1 & T ? true : false;

type Agrees<S, T> = IsAny<S> extends true ? false : S extends z.ZodType
  ? AllTrue<[
      Assignable<z.input<S>, T>,
      Assignable<z.output<S>, T>,
      Same<z.input<S>, T>,
      Same<z.output<S>, T>,
    ]>
  : false;

/** The addresses that fail, so that an objection of the compiler names each. */
type Failing<V> = { [A in keyof V]: V[A] extends true ? never : A }[keyof V];
declare const failing: Failing<Verdicts> | Failing<Statuses>;
export const none: never = failing;
`;

function tupleOf(types: readonly TypeNode[]): TypeNode {
  return factory.createTupleTypeNode([...types]);
}

function reference(name: string, args: readonly TypeNode[]): TypeNode {
  return factory.createTypeReferenceNode(identifier(name), [...args]);
}

/** The name an address has in the program, and in what is reported. */
function nameOf(address: Address): string {
  return address.join(' > ');
}

/** The tables of every address and every operation, for the program above to judge. */
function tables({ addresses, statuses }: Expected): string {
  const pairs = addresses.map((address) => [address, typeAt('Zod', ...address)] as const);
  const each = (name: string, entries: readonly (readonly [string, TypeNode])[]) =>
    exportedInterface(
      identifier(name),
      entries.map(([key, type]) => property(key, type, 'required')),
    );
  const statusesOf = [...statuses].map(([operation, codes]): readonly [string, TypeNode] => {
    const numbers = codes.map((code) =>
      factory.createLiteralTypeNode(factory.createNumericLiteral(code)),
    );
    const held = factory.createTypeOperatorNode(
      // `keyof` gives a number only for a key written as one.
      SyntaxKind.KeyOfKeyword,
      typeAt('Operations', operation, 'responses'),
    );
    return [operation, reference('Same', [held, factory.createUnionTypeNode(numbers)])];
  });
  return print([
    each(
      'Verdicts',
      pairs.map(([address, zod]) => [
        nameOf(address),
        reference('Agrees', [zod, typeAt('Types', ...address)]),
      ]),
    ),
    each('Statuses', statusesOf),
    each(
      'Both',
      pairs.map(([address, zod]) => [
        nameOf(address),
        tupleOf([
          factory.createTypeReferenceNode(
            factory.createQualifiedName(identifier('z'), identifier('input')),
            [zod],
          ),
          factory.createTypeReferenceNode(
            factory.createQualifiedName(identifier('z'), identifier('output')),
            [zod],
          ),
          typeAt('Types', ...address),
        ]),
      ]),
    ),
  ]);
}

/** The program that compares the two modules beside it, at what the document says there is. */
export function comparison(expected: Expected): string {
  return `${COMPARE}${tables(expected)}`;
}

//#endregion
//#region compiling

const DECLARED = new Map<string, SourceFile>();

/**
 * A host that reads the declarations of each library once for every program: those of the
 * language, of Zod and of `openapi-fetch` are the most of what a program reads, and the same in
 * each. No option that differs between the programs here changes how a file is parsed.
 */
function hostOf(options: CompilerOptions): CompilerHost {
  const host = createCompilerHost(options);
  return {
    ...host,
    getSourceFile: (file, ...others) => {
      const known = DECLARED.get(file);
      const read = known ?? host.getSourceFile(file, ...others);
      if (read?.isDeclarationFile === true) {
        DECLARED.set(file, read);
      }
      return read;
    },
  };
}

export function compileWhole(
  folder: string,
  names: readonly string[],
  exactOptionalPropertyTypes: boolean,
): Program {
  const options: CompilerOptions = {
    strict: true,
    exactOptionalPropertyTypes,
    declaration: true,
    emitDeclarationOnly: true,
    target: ScriptTarget.ESNext,
    lib: ['lib.esnext.d.ts', 'lib.dom.d.ts'],
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    types: [],
    skipLibCheck: true,
  };
  return createProgram(
    names.map((name) => join(folder, name)),
    options,
    hostOf(options),
  );
}

function objectionOf({ code, file, start, length, messageText }: Diagnostic): Objection {
  const end = (start ?? 0) + (length ?? 0);
  return {
    code,
    at: file === undefined ? 'no file' : file.text.substring(start ?? 0, end),
    says: flattenDiagnosticMessageText(messageText, ' '),
  };
}

/** What the compiler objects to in one file, or in all of them and the options too. */
export function objectionsIn(program: Program, file?: string): readonly Objection[] {
  const source = file === undefined ? undefined : program.getSourceFile(file);
  if (file !== undefined && source === undefined) {
    throw new Error('the program holds no such file', { cause: file });
  }
  return getPreEmitDiagnostics(program, source).map(objectionOf);
}

/** The size in bytes of each declaration file, and what the compiler objects to in writing them. */
export function declarations(program: Program): {
  readonly sizes: ReadonlyMap<string, number>;
  readonly objections: readonly Objection[];
} {
  const sizes = new Map<string, number>();
  const { diagnostics } = program.emit(undefined, (file, text) => {
    sizes.set(basename(file), Buffer.byteLength(text));
  });
  return { sizes, objections: diagnostics.map(objectionOf) };
}

//#endregion
//#region reading what the compiler made of the tables

interface Walked {
  /** Every key inside a type, with whether it is optional. */
  readonly keys: ReadonlySet<string>;
  /** Where inside it a type is `any`. */
  readonly anys: ReadonlySet<string>;
}

const WHOLE_TEXT = TypeFormatFlags.NoTruncation;

/** Deeper than any schema goes, so that a type which holds itself is found and not followed. */
const DEEPEST = 50;

function walk(checker: TypeChecker, whole: Type): Walked {
  const keys = new Set<string>();
  const anys = new Set<string>();
  const visit = (type: Type, path: readonly string[]): void => {
    if (path.length > DEEPEST) {
      throw new Error('a type goes on for ever', { cause: path });
    }
    if ((type.flags & TypeFlags.Any) !== 0) {
      anys.add(nameOf(path));
    } else if (type.isUnion()) {
      type.types.forEach((one) => {
        visit(one, path);
      });
    } else if ((type.flags & (TypeFlags.Object | TypeFlags.Intersection)) !== 0) {
      inside(type, path);
    }
  };
  const inside = (type: Type, path: readonly string[]): void => {
    for (const { keyType, type: held } of checker.getIndexInfosOfType(type)) {
      const at = [...path, `[${checker.typeToString(keyType)}]`];
      keys.add(nameOf(at));
      visit(held, at);
    }
    // An array's own properties are its methods, which no schema says.
    if (!checker.isArrayType(type)) {
      for (const symbol of checker.getPropertiesOfType(type)) {
        const optional = (symbol.flags & SymbolFlags.Optional) !== 0;
        const at = [...path, optional ? `${symbol.name}?` : symbol.name];
        keys.add(nameOf(at));
        visit(checker.getTypeOfSymbol(symbol), at);
      }
    }
  };
  visit(whole, []);
  return { keys, anys };
}

/** The members of an interface of a file, by name. */
function membersOf(
  program: Program,
  file: string,
  name: string,
): readonly (readonly [string, Type])[] {
  const checker = program.getTypeChecker();
  const found = program
    .getSourceFile(file)
    ?.statements.filter(isInterfaceDeclaration)
    .find((one) => one.name.text === name);
  if (found === undefined) {
    throw new Error('the file holds no such interface', { cause: { file, name } });
  }
  return checker
    .getPropertiesOfType(checker.getTypeAtLocation(found))
    .map((symbol) => [symbol.name, checker.getTypeOfSymbol(symbol)]);
}

function isSame(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean {
  return left.size === right.size && [...left].every((one) => right.has(one));
}

/** What a compiled comparison found, by the verdicts and by the walk. */
export function compared(program: Program, file: string): Compared {
  const checker = program.getTypeChecker();
  const failing = (name: string): readonly string[] =>
    membersOf(program, file, name)
      .filter(([, verdict]) => checker.typeToString(verdict) !== 'true')
      .map(([key]) => key);
  const verdicts = new Set(failing('Verdicts'));
  const read = membersOf(program, file, 'Both').map(([address, both]) => {
    const [input, output, written] = [0, 1, 2].map((index) => {
      const symbol = checker.getPropertyOfType(both, String(index));
      if (symbol === undefined) {
        throw new Error('the comparison has no such type', { cause: { address, index } });
      }
      const type = checker.getTypeOfSymbol(symbol);
      return { text: checker.typeToString(type, undefined, WHOLE_TEXT), ...walk(checker, type) };
    });
    if (input === undefined || output === undefined || written === undefined) {
      throw new Error('the comparison is of three types', { cause: address });
    }
    return { address, input, output, written };
  });
  return {
    mismatches: read
      .filter(({ address }) => verdicts.has(address))
      .map(({ address, output, written }) => ({ address, zod: output.text, types: written.text })),
    keys: read
      .filter(
        ({ input, output, written }) =>
          !isSame(input.keys, written.keys) || !isSame(output.keys, written.keys),
      )
      .map(({ address }) => address),
    anys: read.flatMap(({ address, input, output, written }) =>
      [...new Set([...input.anys, ...output.anys, ...written.anys])].map((at) =>
        at === '' ? address : `${address} > ${at}`,
      ),
    ),
    statuses: failing('Statuses'),
  };
}

//#endregion
//#region finding a place in a printed module

function keyOf(node: Node): string | undefined {
  if (isPropertySignature(node) || isPropertyAssignment(node)) {
    const { name } = node;
    return isStringLiteral(name) || isNumericLiteral(name) ? name.text : undefined;
  }
  if (isInterfaceDeclaration(node)) {
    return node.name.text;
  }
  return isVariableDeclaration(node) && isIdentifier(node.name) ? node.name.text : undefined;
}

/** Whether a node of a parsed module stands under these keys, and under no more. */
export function isAt(node: Node, ...keys: readonly string[]): boolean {
  const found: string[] = [];
  // A node made in place of another has no parent, though the compiler's types say it has.
  let here: Node | undefined = node;
  while (here !== undefined) {
    const key = keyOf(here);
    found.unshift(...(key === undefined ? [] : [key]));
    here = here.parent;
  }
  return found.length === keys.length && found.every((key, index) => key === keys[index]);
}

//#endregion
