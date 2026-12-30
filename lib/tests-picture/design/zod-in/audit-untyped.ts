/**
 * Where the checker knows nothing of a value, the audit sees nothing done to it: a method
 * called on an `any` has no declaration. So an untyped value is refused where it is put to
 * use: where a member of it is named, where it is called, and where it is given a type.
 * Data read as `unknown`, and handed on as `unknown`, is no fault.
 */

import {
  isArrayLiteralExpression,
  isAsExpression,
  isCallExpression,
  isElementAccessExpression,
  isExpression,
  isIdentifier,
  isJSDocSignature,
  isNewExpression,
  isParenthesizedExpression,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isSpreadAssignment,
  isSpreadElement,
  isTaggedTemplateExpression,
  isTypeAssertionExpression,
  isVariableDeclaration,
  TypeFlags,
} from 'typescript';
import type {
  CallExpression,
  ElementAccessExpression,
  Expression,
  NewExpression,
  Node,
  PropertyAccessExpression,
  Type,
  TypeChecker,
} from 'typescript';

import {
  behind,
  found,
  isMention,
  isSchema,
  isUntyped,
  mayBeCalled,
  symbolAt,
  valuesIn,
} from './audit-source.js';
import type { Audited, Finding } from './audit-source.js';

/** Every value the checker knows nothing of, where it is put to use or handed out. */
export function auditUntyped(audited: Audited): Finding[] {
  return audited.own.flatMap((file) => [
    ...valuesIn(file)
      .filter((node) => isPutToUse(audited, node) || isRecast(audited, node))
      .map((node) => found('untyped', node)),
    ...auditExports(audited, file),
  ]);
}

/** An export of no type may be a schema, and nothing says what it holds. */
function auditExports({ checker }: Audited, file: Node): Finding[] {
  const module = checker.getSymbolAtLocation(file);
  return (module === undefined ? [] : checker.getExportsOfModule(module))
    .map((symbol) => behind(checker, symbol))
    .filter((symbol) => symbol.valueDeclaration && isUntyped(checker.getTypeOfSymbol(symbol)))
    .map((symbol) => found('untyped', symbol.valueDeclaration ?? file));
}

//#region any

function isValue(node: Node): node is Expression {
  return isExpression(node) && (!isIdentifier(node) || isMention(node));
}

function isPutToUse(audited: Audited, node: Node): boolean {
  if (!isValue(node) || isParenthesizedExpression(node)) {
    return false;
  }
  const { checker } = audited;
  if (!isAny(checker, node)) {
    return isTold(audited, node);
  }
  if (isFrom(node) && isAny(checker, node.expression)) {
    return false; // The value it starts from is refused, and once will do.
  }
  const { outer, parent } = placeOf(node);
  return isTakenApart(outer, parent) || isGivenType(audited, outer, parent);
}

/** Whether an expression is a member of another, or a call of it. */
function isFrom(
  node: Node,
): node is PropertyAccessExpression | ElementAccessExpression | CallExpression | NewExpression {
  return (
    isPropertyAccessExpression(node) ||
    isElementAccessExpression(node) ||
    isCallExpression(node) ||
    isNewExpression(node)
  );
}

function isAny(checker: TypeChecker, node: Node): boolean {
  return (checker.getTypeAtLocation(node).flags & TypeFlags.Any) !== 0;
}

/** An expression with the brackets round it, and what holds them. */
function placeOf(node: Expression): { outer: Expression; parent: Node } {
  return isParenthesizedExpression(node.parent)
    ? placeOf(node.parent)
    : { outer: node, parent: node.parent };
}

function isTakenApart(node: Expression, parent: Node): boolean {
  if (isFrom(parent)) {
    return parent.expression === node;
  }
  return (
    isTaggedTemplateExpression(parent) || isSpreadElement(parent) || isSpreadAssignment(parent)
  );
}

/** Whether the place an untyped value stands in gives it a type, or keeps it out of sight. */
function isGivenType({ checker }: Audited, node: Expression, parent: Node): boolean {
  if (isAsExpression(parent) || isTypeAssertionExpression(parent)) {
    return false;
  }
  if (isVariableDeclaration(parent) && parent.type === undefined) {
    return !isIdentifier(parent.name);
  }
  const expected = checker.getContextualType(node);
  const isCall = isCallExpression(parent) || isNewExpression(parent);
  if (isCall && (expected === undefined || (expected.flags & TypeFlags.Unknown) === 0)) {
    return !isUntyped(parameterOf(checker, parent, node) ?? checker.getTypeAtLocation(node));
  }
  // Held in an array or an object, it would be out of sight when that is handed on.
  const isHeld = isPropertyAssignment(parent) || isArrayLiteralExpression(parent);
  return expected !== undefined && (isHeld || !isUntyped(expected));
}

/**
 * What a function declares of the argument it is given. The type expected at the call will
 * not do: `array<T>(of: T)` given an `any` expects an `any`.
 */
function parameterOf(
  checker: TypeChecker,
  call: CallExpression | NewExpression,
  argument: Expression,
): Type | undefined {
  const { declaration } = checker.getResolvedSignature(call) ?? {};
  if (declaration === undefined || isJSDocSignature(declaration)) {
    return undefined;
  }
  const parameters = checker.getSignatureFromDeclaration(declaration)?.parameters ?? [];
  const at = call.arguments?.indexOf(argument) ?? 0;
  const parameter = parameters[at] ?? parameters.at(-1);
  if (parameter === undefined) {
    return undefined;
  }
  const type = checker.getTypeOfSymbol(parameter);
  const isRest =
    at >= declaration.parameters.length - 1 &&
    declaration.parameters.at(-1)?.dotDotDotToken !== undefined;
  return isRest ? (type.getNumberIndexType() ?? type) : type;
}

//#endregion
//#region unknown

/** A cast between a schema and what is not one, or from a value of which nothing is known. */
function isRecast(audited: Audited, node: Node): boolean {
  if (!isAsExpression(node) && !isTypeAssertionExpression(node)) {
    return false;
  }
  const { checker } = audited;
  const to = checker.getTypeFromTypeNode(node.type);
  if (isUntyped(to)) {
    return false;
  }
  const from = checker.getTypeAtLocation(node.expression);
  const isBare = (from.flags & TypeFlags.NonPrimitive) !== 0 || isUntyped(from);
  return isBare || isSchema(audited, from) !== isSchema(audited, to);
}

/** `unknown` that a test has told to be a schema, or a function, is still from nowhere seen. */
function isTold(audited: Audited, node: Expression): boolean {
  if (!isIdentifier(node)) {
    return false;
  }
  const symbol = symbolAt(audited, node);
  const { checker } = audited;
  if (symbol?.valueDeclaration === undefined || !isUntyped(checker.getTypeOfSymbol(symbol))) {
    return false;
  }
  const type = checker.getTypeAtLocation(node);
  const isUsable = isSchema(audited, type) || (!isUntyped(type) && mayBeCalled(type));
  return isUsable && !isOnlyAskedAbout(audited, node.parent);
}

/** `known.includes(value)`: a question asked of JavaScript's own library, which keeps nothing. */
function isOnlyAskedAbout({ checker, program }: Audited, call: Node): boolean {
  const signature = isCallExpression(call) ? checker.getResolvedSignature(call) : undefined;
  const file = signature?.declaration?.getSourceFile();
  return (
    signature !== undefined &&
    file !== undefined &&
    program.isSourceFileDefaultLibrary(file) &&
    (signature.getReturnType().flags & TypeFlags.BooleanLike) !== 0
  );
}

//#endregion
