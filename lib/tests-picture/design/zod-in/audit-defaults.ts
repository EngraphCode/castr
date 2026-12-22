/**
 * A default is proven to be data (Z04a). Zod keeps `.default('x')` and
 * `.default(() => 'x')` alike, and reading either calls the author's function, so only the
 * source tells them apart. One form is safe: literal data, written at a call that the
 * checker resolves to Zod's own `.default`.
 */

import {
  SyntaxKind,
  isArrayLiteralExpression,
  isAsExpression,
  isCallExpression,
  isComputedPropertyName,
  isConstTypeReference,
  isIdentifier,
  isNoSubstitutionTemplateLiteral,
  isNumericLiteral,
  isObjectLiteralExpression,
  isParenthesizedExpression,
  isPrefixUnaryExpression,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isSatisfiesExpression,
  isStringLiteral,
} from 'typescript';
import type { CallExpression, Expression, Node, ObjectLiteralElementLike } from 'typescript';

import { found, isZodsOwn, symbolAt, valuesIn } from './audit-source.js';
import type { Audited, Finding } from './audit-source.js';

const WORDS: ReadonlySet<SyntaxKind> = new Set([
  SyntaxKind.TrueKeyword,
  SyntaxKind.FalseKeyword,
  SyntaxKind.NullKeyword,
]);

/** Whether an expression is data as it stands: nothing in it is computed, named or cast. */
function isData(node: Expression): boolean {
  if (isParenthesizedExpression(node) || isSatisfiesExpression(node)) {
    return isData(node.expression);
  }
  if (isAsExpression(node)) {
    return isConstTypeReference(node.type) && isData(node.expression);
  }
  if (isArrayLiteralExpression(node)) {
    return node.elements.every(isData);
  }
  if (isObjectLiteralExpression(node)) {
    return node.properties.every(isDataMember);
  }
  return isScalar(node);
}

function isScalar(node: Expression): boolean {
  if (isPrefixUnaryExpression(node)) {
    return node.operator === SyntaxKind.MinusToken && isFiniteNumber(node.operand);
  }
  return (
    isStringLiteral(node) ||
    isNoSubstitutionTemplateLiteral(node) ||
    isFiniteNumber(node) ||
    WORDS.has(node.kind)
  );
}

/** A number JSON can hold: `1e999` is a literal, and is infinity. */
function isFiniteNumber(node: Expression): boolean {
  return isNumericLiteral(node) && Number.isFinite(Number(node.text));
}

/** `{ __proto__: {} }` sets what the object inherits from, and gives it no such member. */
function isDataMember(member: ObjectLiteralElementLike): boolean {
  return (
    isPropertyAssignment(member) &&
    !isComputedPropertyName(member.name) &&
    !(
      (isIdentifier(member.name) || isStringLiteral(member.name)) &&
      member.name.text === '__proto__'
    ) &&
    isData(member.initializer)
  );
}

/** Whether a node is a call of Zod's own `.default`, which is the only form judged here. */
export function isDefaultCall(audited: Audited, node: Node): node is CallExpression {
  if (!isCallExpression(node) || !isPropertyAccessExpression(node.expression)) {
    return false;
  }
  const { name } = node.expression;
  const declared = audited.checker.getResolvedSignature(node)?.declaration;
  return (
    name.text === 'default' &&
    isZodsOwn(audited, symbolAt(audited, name)) &&
    declared !== undefined &&
    audited.isZods(declared.getSourceFile())
  );
}

/** Every call of Zod's own `.default` whose value is not proven to be data. */
export function auditDefaults(audited: Audited): Finding[] {
  return audited.own
    .flatMap(valuesIn)
    .filter((node) => isDefaultCall(audited, node))
    .filter(({ arguments: [only, ...more] }) => !only || more.length > 0 || !isData(only))
    .map((call) => found('default', call.arguments[0] ?? call));
}
