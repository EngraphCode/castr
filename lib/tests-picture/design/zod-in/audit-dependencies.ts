/**
 * The audit knows what it cannot see (Z05). A package that gives its declarations and no
 * source can set any default inside, and its types need not say so. So each value from
 * such a module that is a schema, or that gives or holds one, is refused, and the finding
 * names the module as the import does.
 */

import {
  ObjectFlags,
  isCallExpression,
  isExportDeclaration,
  isImportDeclaration,
  isNewExpression,
  isPropertyAccessExpression,
  isSourceFile,
  isStringLiteral,
  isTaggedTemplateExpression,
} from 'typescript';
import type {
  CallLikeExpression,
  Declaration,
  Expression,
  Node,
  SourceFile,
  Symbol as TsSymbol,
  Type,
  TypeReference,
} from 'typescript';

import {
  behind,
  found,
  isDeclaredOnly,
  isMention,
  isModule,
  isSchema,
  oneOf,
  symbolAt,
  valuesIn,
} from './audit-source.js';
import type { Audited, Finding } from './audit-source.js';

/** Every schema whose making the audit has no source for, and everything that gives one. */
export function auditDependencies(audited: Audited): Finding[] {
  const reach = reachOf(audited);
  const sourceless = (declarations: readonly Declaration[] | undefined): boolean =>
    declarations?.some((each) => isSourceless(audited, each)) ?? false;

  const isUnseen = (node: Node): node is Expression => {
    if (isCallLike(node)) {
      const made = audited.checker.getResolvedSignature(node)?.declaration;
      return made !== undefined && sourceless([made]) && reach(typeAt(audited, node));
    }
    if (!isMention(node) && !isMemberOfModule(audited, node)) {
      return false;
    }
    const symbol = symbolAt(audited, isPropertyAccessExpression(node) ? node.name : node);
    return !isModule(symbol) && sourceless(symbol?.declarations) && reach(typeAt(audited, node));
  };

  return audited.own.flatMap((file) => [
    ...valuesIn(file)
      .filter(isUnseen)
      .map((node) => found('no-source', node, importOf(audited, node))),
    ...handedOn(audited, file)
      .filter(({ symbol }) => sourceless(symbol.declarations))
      .filter(({ symbol }) => reach(audited.checker.getTypeOfSymbol(symbol)))
      .map(({ node, from }) => found('no-source', node, from)),
  ]);
}

function typeAt({ checker }: Audited, node: Node): Type {
  return checker.getTypeAtLocation(node);
}

type CallLike = Extract<CallLikeExpression, Expression>;

function isCallLike(node: Node): node is CallLike {
  return isCallExpression(node) || isNewExpression(node) || isTaggedTemplateExpression(node);
}

/** `dep.schema`, where `dep` is a module whole. */
function isMemberOfModule(audited: Audited, node: Node): boolean {
  return isPropertyAccessExpression(node) && isModule(typeAt(audited, node.expression).symbol);
}

/** Whether a thing is declared, and no source of the author's says how it is made. */
function isSourceless({ isZods, program }: Audited, declaration: Declaration): boolean {
  const file = declaration.getSourceFile();
  return !isZods(file) && !program.isSourceFileDefaultLibrary(file) && isDeclaredOnly(declaration);
}

//#region what a module hands on

interface HandedOn {
  readonly node: Node;
  readonly symbol: TsSymbol;
  readonly from?: string;
}

/** What a file exports from another without using it: `export { schema } from 'dep'`. */
function handedOn({ checker }: Audited, file: SourceFile): HandedOn[] {
  const module = checker.getSymbolAtLocation(file);
  if (module === undefined) {
    return [];
  }
  const first = file.statements.find((each) => isExportDeclaration(each) && each.moduleSpecifier);
  return checker.getExportsOfModule(module).map((exported) => {
    const stated = exported.declarations?.[0];
    const node = stated?.getSourceFile() === file ? stated : (first ?? file);
    const from = moduleNamed(node);
    return { node, symbol: behind(checker, exported), ...(from === undefined ? {} : { from }) };
  });
}

//#endregion
//#region the import

/**
 * The module a value comes from, in the words of the import that brought its name here. A
 * value that came by a type alone has no such import, and its declaration's file is named.
 */
function importOf({ checker }: Audited, node: Node): string | undefined {
  const brought = checker.getSymbolAtLocation(rootOf(node))?.declarations?.[0];
  const named = brought && moduleNamed(brought);
  const made = isCallLike(node) ? checker.getResolvedSignature(node)?.declaration : undefined;
  return named ?? made?.getSourceFile().fileName;
}

/** The name a chain of members and calls starts from. */
function rootOf(node: Node): Node {
  if (isCallExpression(node) || isNewExpression(node) || isPropertyAccessExpression(node)) {
    return rootOf(node.expression);
  }
  return isTaggedTemplateExpression(node) ? rootOf(node.tag) : node;
}

function moduleNamed(declaration: Node): string | undefined {
  for (let node = declaration; !isSourceFile(node); node = node.parent) {
    if (isImportDeclaration(node) || isExportDeclaration(node)) {
      const { moduleSpecifier } = node;
      return moduleSpecifier && isStringLiteral(moduleSpecifier) ? moduleSpecifier.text : undefined;
    }
  }
  return undefined;
}

//#endregion
//#region types that reach a schema

/** More types than this, and the answer is "perhaps", which is refused. */
const MOST_TYPES = 20_000;

/** Whether a value of a type is a schema, or holds one, or gives one when it is called. */
function reachOf(audited: Audited): (type: Type) => boolean {
  const { checker, program } = audited;
  const known = new Map<Type, boolean>();

  const isTheLibrarys = (type: Type): boolean =>
    type
      .getSymbol()
      ?.declarations?.every((each) => program.isSourceFileDefaultLibrary(each.getSourceFile())) ??
    false;

  const nextTo = (type: Type): readonly Type[] => {
    if (type.isUnionOrIntersection()) {
      return type.types;
    }
    const given = isReference(type) ? checker.getTypeArguments(type) : [];
    if (isTheLibrarys(type)) {
      return given;
    }
    const gives = [...type.getCallSignatures(), ...type.getConstructSignatures()];
    return [
      ...given,
      ...gives.map((signature) => signature.getReturnType()),
      ...type.getProperties().map((member) => checker.getTypeOfSymbol(member)),
    ];
  };

  const search = (start: Type): boolean => {
    const seen = new Set([start]);
    for (const type of seen) {
      if (seen.size > MOST_TYPES || oneOf(type).some((each) => isSchema(audited, each))) {
        return true;
      }
      for (const next of nextTo(type)) {
        seen.add(next);
      }
    }
    return false;
  };

  return (type) => {
    const answer = known.get(type) ?? search(type);
    known.set(type, answer);
    return answer;
  };
}

function isReference(type: Type): type is TypeReference {
  return (
    'objectFlags' in type &&
    typeof type.objectFlags === 'number' &&
    (type.objectFlags & ObjectFlags.Reference) !== 0
  );
}

//#endregion
