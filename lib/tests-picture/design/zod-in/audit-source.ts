/**
 * What every part of the audit shares: the program a Zod module makes with all it
 * imports, the places in it that are values, and what the type checker knows of them.
 *
 * The audit reads syntax nodes, symbols and types, and never a file's text. A name is
 * compared whole.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  SymbolFlags,
  SyntaxKind,
  TypeFlags,
  canHaveModifiers,
  createProgram,
  forEachChild,
  getModifiers,
  isExpressionWithTypeArguments,
  isHeritageClause,
  isIdentifier,
  isShorthandPropertyAssignment,
  isTypeNode,
  sys,
} from 'typescript';
import type {
  CompilerHost,
  Declaration,
  Identifier,
  Node,
  Program,
  SourceFile,
  Symbol as TsSymbol,
  Type,
  TypeChecker,
} from 'typescript';
import * as z from 'zod';

/** What a module may hide from a reader of its schemas at runtime. */
type Hidden =
  /** A default that is not proven to be data. */
  | 'default'
  | 'prefault'
  | 'brand'
  | 'message-function'
  /** A check's own condition. */
  | 'when'
  /** The author's own function, where the definition shows none: a parser, or a format's test. */
  | 'own-code'
  /** A schema, or its definition, made or changed by hand. */
  | 'by-hand'
  /** A member of a schema, or of Zod, reached by a computed name or by reflection. */
  | 'computed'
  /** A value the checker knows nothing of, put to use. */
  | 'untyped'
  /** A schema from a module that has declarations and no source. */
  | 'no-source';

/** One construct the audit refuses, and where it stands. Lines and columns count from 1. */
export interface Finding {
  readonly hidden: Hidden;
  readonly file: string;
  readonly line: number;
  readonly column: number;
  /** The module a schema without source comes from, as the import names it, or else its file. */
  readonly from?: string;
}

/** A program to audit, with the files of it that are the author's own. */
export interface Audited {
  readonly program: Program;
  readonly checker: TypeChecker;
  readonly own: readonly SourceFile[];
  readonly isZods: (file: SourceFile) => boolean;
}

//#region the program

const Manifest = z.object({ name: z.string() });

/** The name of the package a folder belongs to: that of the nearest manifest with a name. */
function packageOf(folder: string): string | undefined {
  const path = join(folder, 'package.json');
  if (sys.fileExists(path)) {
    const manifest = Manifest.safeParse(JSON.parse(readFileSync(path, 'utf8')));
    if (manifest.success) {
      return manifest.data.name;
    }
  }
  const above = dirname(folder);
  return above === folder ? undefined : packageOf(above);
}

/** The program of these modules, and of all they import. */
export function openModules(paths: readonly string[], host?: CompilerHost): Audited {
  const program = createProgram(
    paths,
    {
      strict: true,
      allowJs: true,
      checkJs: true,
      noEmit: true,
      skipLibCheck: true,
      resolveJsonModule: true,
      module: ModuleKind.NodeNext,
      moduleResolution: ModuleResolutionKind.NodeNext,
      target: ScriptTarget.ES2024,
      types: ['node'],
    },
    host,
  );
  return auditedOf(program);
}

function auditedOf(program: Program): Audited {
  const known = new Map<string, boolean>();
  const isZods = (file: SourceFile): boolean => {
    const folder = dirname(file.fileName);
    const answer = known.get(folder) ?? packageOf(folder) === 'zod';
    known.set(folder, answer);
    return answer;
  };
  const own = program.getSourceFiles().filter((file) => !file.isDeclarationFile && !isZods(file));
  return { program, checker: program.getTypeChecker(), own, isZods };
}

//#endregion
//#region places

/** Every node of a file that is, or holds, a value: types are left out. */
export function valuesIn(file: SourceFile): Node[] {
  const found: Node[] = [];
  const visit = (node: Node): void => {
    if (isExpressionWithTypeArguments(node)) {
      const clause = node.parent;
      if (!isHeritageClause(clause) || clause.token === SyntaxKind.ExtendsKeyword) {
        visit(node.expression);
      }
      return;
    }
    if (isTypeNode(node) || TYPES_ONLY.has(node.kind)) {
      return;
    }
    found.push(node);
    forEachChild(node, visit);
  };
  forEachChild(file, visit);
  return found;
}

/** Statements that hold no value. What an import brings in is judged where it is used. */
const TYPES_ONLY: ReadonlySet<SyntaxKind> = new Set([
  SyntaxKind.InterfaceDeclaration,
  SyntaxKind.TypeAliasDeclaration,
  SyntaxKind.ImportDeclaration,
  SyntaxKind.ExportDeclaration,
]);

/** One finding, at the place of a node. */
export function found(hidden: Hidden, node: Node, from?: string): Finding {
  const file = node.getSourceFile();
  const at = file.getLineAndCharacterOfPosition(node.getStart(file));
  return {
    hidden,
    file: file.fileName,
    line: at.line + 1,
    column: at.character + 1,
    ...(from === undefined ? {} : { from }),
  };
}

//#endregion
//#region symbols and types

/** What a name stands for, behind every import and export that renames it. */
export function symbolAt({ checker }: Audited, name: Node): TsSymbol | undefined {
  const symbol = isShorthandPropertyAssignment(name.parent)
    ? checker.getShorthandAssignmentValueSymbol(name.parent)
    : checker.getSymbolAtLocation(name);
  return symbol && behind(checker, symbol);
}

/** What a symbol stands for, behind every import and export that renames it. */
export function behind(checker: TypeChecker, symbol: TsSymbol): TsSymbol {
  return symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

/** Whether Zod declares this. */
export function isZodsOwn({ isZods }: Audited, symbol: TsSymbol | undefined): boolean {
  return symbol?.declarations?.some((each) => isZods(each.getSourceFile())) ?? false;
}

/** Whether a symbol stands for a whole module. */
export function isModule(symbol: TsSymbol | undefined): boolean {
  return symbol !== undefined && (symbol.flags & SymbolFlags.ValueModule) !== 0;
}

/** The types a value of this type may have: the members of a union, or the type alone. */
export function oneOf(type: Type): readonly Type[] {
  return type.isUnion() ? type.types : [type];
}

/** Whether the checker knows nothing of a value: `any`, and `unknown` beside it. */
export function isUntyped(type: Type): boolean {
  return (type.flags & (TypeFlags.Any | TypeFlags.Unknown)) !== 0;
}

/** Whether a value may be a schema, or a check, of Zod's. */
export function isSchema({ checker }: Audited, type: Type): boolean {
  return oneOf(type).some((each) => {
    const inner = each.getProperty('_zod');
    if (inner === undefined) {
      return false;
    }
    const internals = checker.getTypeOfSymbol(inner);
    // An error of Zod's has a `_zod` too, with neither of these.
    return ['traits', 'check'].some((name) => internals.getProperty(name) !== undefined);
  });
}

/** Whether a value may be a function, or may be anything. */
export function mayBeCalled(type: Type): boolean {
  return oneOf(type).some(
    (each) =>
      isUntyped(each) ||
      each.getCallSignatures().length > 0 ||
      each.getConstructSignatures().length > 0,
  );
}

/** Whether a declaration says what a thing is and not how it is made. */
export function isDeclaredOnly(declaration: Declaration): boolean {
  const file = declaration.getSourceFile();
  for (let node: Node = declaration; node !== file; node = node.parent) {
    if (
      canHaveModifiers(node) &&
      getModifiers(node)?.some(({ kind }) => kind === SyntaxKind.DeclareKeyword) === true
    ) {
      return true;
    }
  }
  return file.isDeclarationFile;
}

/** A name that stands for a value, where it names no declaration, member or label. */
export function isMention(node: Node): node is Identifier {
  if (!isIdentifier(node)) {
    return false;
  }
  const { parent } = node;
  const isName =
    ('name' in parent && parent.name === node) ||
    ('propertyName' in parent && parent.propertyName === node) ||
    ('label' in parent && parent.label === node);
  return isShorthandPropertyAssignment(parent) || !isName;
}

//#endregion
