/**
 * Every other route to what a schema hides is refused (Z04b). A rule that looked for the
 * unsafe forms would miss the next one, so the rule is the other way round: a mention of
 * a default is refused wherever it is not the call `audit-defaults` judges, and so is each
 * way to reach one that leaves no mention.
 */

import {
  SyntaxKind,
  forEachChild,
  isArrayLiteralExpression,
  isBinaryExpression,
  isBindingElement,
  isCallExpression,
  isComputedPropertyName,
  isElementAccessExpression,
  isIdentifier,
  isNewExpression,
  isObjectBindingPattern,
  isObjectLiteralExpression,
  isPropertyAccessExpression,
  isSpreadElement,
  isStringLiteralLike,
  isVariableDeclaration,
} from 'typescript';
import type {
  BinaryExpression,
  BindingElement,
  CallExpression,
  ElementAccessExpression,
  Expression,
  NewExpression,
  Node,
  PropertyAccessExpression,
  Type,
} from 'typescript';

import { isDefaultCall } from './audit-defaults.js';
import {
  found,
  isMention,
  isModule,
  isSchema,
  isZodsOwn,
  mayBeCalled,
  oneOf,
  symbolAt,
  valuesIn,
} from './audit-source.js';
import type { Audited, Finding } from './audit-source.js';
import { auditUntyped } from './audit-untyped.js';

type Kind = Finding['hidden'];

/** What Zod exports, or gives its schemas, that hides something or makes a schema by hand. */
const ZODS: ReadonlyMap<string, Kind> = new Map([
  ...each('default', ['default', '_default', 'ZodDefault', '$ZodDefault', 'ZodMiniDefault']),
  ...each('prefault', ['prefault', 'ZodPrefault', '$ZodPrefault', 'ZodMiniPrefault']),
  ...each('brand', ['brand']),
  ...each('own-code', ['withParser', '_stringFormat']),
  ...each('by-hand', ['$constructor', 'init']),
]);

/** The methods that hide something, whoever declares them: a schema can be held as another type. */
const ANYONES: ReadonlyMap<string, Kind> = new Map([
  ['default', 'default'],
  ['prefault', 'prefault'],
  ['brand', 'brand'],
]);

/** What JavaScript gives for reaching a member by no name, or for running code from text. */
const REFLECTION: ReadonlySet<string> = new Set(['Reflect', 'Proxy', 'Function', 'eval']);

/** The options of a schema, or of a check, that may be a function and leave no trace of it. */
const OPTIONS: ReadonlyMap<string, Kind> = new Map([
  ['error', 'message-function'],
  ['message', 'message-function'],
  ['customError', 'message-function'],
  ['when', 'when'],
]);

function each(kind: Kind, names: readonly string[]): (readonly [string, Kind])[] {
  return names.map((name) => [name, kind]);
}

/** Every route to something hidden, but the one call whose default `audit-defaults` judges. */
export function auditRoutes(audited: Audited): Finding[] {
  const mentioned = audited.own.flatMap(valuesIn).flatMap((node) => {
    const hidden = new Set(JUDGES.flatMap((judge) => judge(audited, node) ?? []));
    return [...hidden].map((kind) => found(kind, node));
  });
  return [...mentioned, ...auditUntyped(audited)];
}

type Judge = (audited: Audited, node: Node) => Kind | readonly Kind[] | undefined;

const JUDGES: readonly Judge[] = [
  (audited, node) => (isMention(node) ? judgeMention(audited, node) : undefined),
  (audited, node) => (isPropertyAccessExpression(node) ? judgeMember(audited, node) : undefined),
  (audited, node) => (isElementAccessExpression(node) ? judgeComputed(audited, node) : undefined),
  (audited, node) => (isBindingElement(node) ? judgeTaken(audited, node) : undefined),
  (audited, node) => (isAssignment(node) ? judgeAssignment(audited, node) : undefined),
  (audited, node) =>
    isCallExpression(node) || isNewExpression(node) ? judgeCall(audited, node) : undefined,
];

//#region names

function judgeMention(audited: Audited, node: Node & Expression): Kind | undefined {
  const symbol = symbolAt(audited, node);
  if (symbol === undefined) {
    return undefined;
  }
  if (isZodsOwn(audited, symbol)) {
    return isModule(symbol)
      ? judgeWholeOfZod(node)
      : (ZODS.get(symbol.name) ?? judgeByCall(audited, node, symbol.name));
  }
  const isGlobal = symbol.declarations?.some((declaration) =>
    audited.program.isSourceFileDefaultLibrary(declaration.getSourceFile()),
  );
  return isGlobal === true && REFLECTION.has(symbol.name) ? 'computed' : undefined;
}

/** Zod itself may have its members named. Handed on whole, what is taken from it is not seen. */
function judgeWholeOfZod(node: Expression): Kind | undefined {
  const { parent } = node;
  const isNamed =
    (isPropertyAccessExpression(parent) || isElementAccessExpression(parent)) &&
    parent.expression === node;
  const isRenamed = isVariableDeclaration(parent) && parent.type === undefined;
  return isNamed || isRenamed ? undefined : 'computed';
}

function judgeMember(audited: Audited, node: PropertyAccessExpression): Kind | undefined {
  if (isDefaultCall(audited, node.parent) && node.parent.expression === node) {
    return undefined;
  }
  const symbol = symbolAt(audited, node.name);
  if (isModule(symbol)) {
    return isZodsOwn(audited, symbol) ? judgeWholeOfZod(node) : undefined;
  }
  if (isZodsOwn(audited, symbol)) {
    return ZODS.get(symbol?.name ?? '') ?? judgeByCall(audited, node, symbol?.name);
  }
  if (isModule(audited.checker.getTypeAtLocation(node.expression).symbol)) {
    return undefined;
  }
  return mayBeCalled(audited.checker.getTypeAtLocation(node))
    ? ANYONES.get(node.name.text)
    : undefined;
}

/** Two functions of Zod's are told safe by how they are called, and by nothing else. */
const BY_CALL: ReadonlyMap<string, Kind> = new Map([
  ['clone', 'by-hand'],
  ['stringFormat', 'own-code'],
]);

function judgeByCall(audited: Audited, node: Expression, name = ''): Kind | undefined {
  const { parent } = node;
  const isCalled = isCallExpression(parent) && parent.expression === node;
  const given = isCalled ? [...parent.arguments] : [];
  // `clone()` gives the schema again; `clone(definition)` gives one of any definition.
  const isPlainClone = name === 'clone' && isCalled && given.length === 0;
  return isPlainClone || (name === 'stringFormat' && isTestedByPattern(audited, given))
    ? undefined
    : BY_CALL.get(name);
}

/** With a pattern among its options, a format tested by a function looks like a pattern. */
function isTestedByPattern({ checker }: Audited, given: readonly Expression[]): boolean {
  const test = given[1];
  return (
    test !== undefined &&
    !given.some(isSpreadElement) &&
    !mayBeCalled(checker.getTypeAtLocation(test))
  );
}

//#endregion
//#region members by other ways than a name

/** Whether a value is Zod itself, or a module of it. */
function isZod(audited: Audited, type: Type): boolean {
  return isModule(type.symbol) && isZodsOwn(audited, type.symbol);
}

/** Whether a value has a method that hides something. */
function hasHidden(audited: Audited, type: Type): boolean {
  return [...ANYONES.keys()].some((name) =>
    oneOf(type).some((one) => {
      const member = one.getProperty(name);
      return member !== undefined && mayBeCalled(audited.checker.getTypeOfSymbol(member));
    }),
  );
}

function judgeComputed(audited: Audited, node: ElementAccessExpression): Kind | undefined {
  const type = audited.checker.getTypeAtLocation(node.expression);
  if (isSchema(audited, type) || isZod(audited, type)) {
    return 'computed';
  }
  const { argumentExpression: key } = node;
  const isOther = isStringLiteralLike(key) && !ANYONES.has(key.text);
  return !isOther && hasHidden(audited, type) ? 'computed' : undefined;
}

/** `const { default: d } = schema`, and every name a pattern takes a member by. */
function judgeTaken(audited: Audited, node: BindingElement): Kind | undefined {
  if (!isObjectBindingPattern(node.parent)) {
    return undefined;
  }
  const type = audited.checker.getTypeAtLocation(node.parent);
  const key = node.propertyName ?? node.name;
  if (node.dotDotDotToken !== undefined || isComputedPropertyName(key)) {
    return isSchema(audited, type) || hasHidden(audited, type) || isZod(audited, type)
      ? 'computed'
      : undefined;
  }
  if (!isIdentifier(key) && !isStringLiteralLike(key)) {
    return undefined;
  }
  const member = type.getProperty(key.text);
  if (member === undefined || !mayBeCalled(audited.checker.getTypeOfSymbol(member))) {
    return undefined;
  }
  return isZodsOwn(audited, member)
    ? (ZODS.get(key.text) ?? BY_CALL.get(key.text))
    : ANYONES.get(key.text);
}

function isAssignment(node: Node): node is BinaryExpression {
  return (
    isBinaryExpression(node) &&
    node.operatorToken.kind >= SyntaxKind.FirstAssignment &&
    node.operatorToken.kind <= SyntaxKind.LastAssignment
  );
}

/** An assignment that takes members by a pattern, or that changes a schema. */
function judgeAssignment(audited: Audited, { left, right }: BinaryExpression): Kind | undefined {
  if (isObjectLiteralExpression(left) || isArrayLiteralExpression(left)) {
    const isFromSchema = isSchema(audited, audited.checker.getTypeAtLocation(right));
    return isFromSchema || takesHidden(left) ? 'computed' : undefined;
  }
  const isChange =
    isPropertyAccessExpression(left) && isZodsOwn(audited, symbolAt(audited, left.name));
  return isChange ? 'by-hand' : undefined;
}

/** Whether a pattern, at any depth, names a hidden member or computes the name of one. */
function takesHidden(pattern: Node): boolean {
  const named = isObjectLiteralExpression(pattern) ? pattern.properties : [];
  const isNamed = named.some(
    ({ name }) =>
      name !== undefined &&
      (isComputedPropertyName(name) ||
        ((isIdentifier(name) || isStringLiteralLike(name)) && ANYONES.has(name.text))),
  );
  return isNamed || forEachChild(pattern, takesHidden) === true;
}

//#endregion
//#region calls

function judgeCall(
  audited: Audited,
  node: CallExpression | NewExpression,
): Kind | readonly Kind[] | undefined {
  const { checker, isZods, program } = audited;
  const declared = checker.getResolvedSignature(node)?.declaration?.getSourceFile();
  if (declared === undefined) {
    return undefined;
  }
  if (isZods(declared)) {
    const makes = isNewExpression(node) && isSchema(audited, checker.getTypeAtLocation(node));
    return makes ? 'by-hand' : judgeOptions(audited, node);
  }
  const isObjects =
    isPropertyAccessExpression(node.expression) &&
    symbolAt(audited, node.expression.expression)?.name === 'Object';
  const takes = argumentTypes(audited, node).some((type) => isSchema(audited, type));
  return isObjects && takes && program.isSourceFileDefaultLibrary(declared)
    ? 'computed'
    : undefined;
}

function argumentTypes({ checker }: Audited, node: CallExpression | NewExpression): Type[] {
  return (node.arguments ?? []).map((argument) => {
    if (!isSpreadElement(argument)) {
      return checker.getTypeAtLocation(argument);
    }
    const spread = checker.getTypeAtLocation(argument.expression);
    return spread.getNumberIndexType() ?? spread;
  });
}

/** The options of a call to Zod that may be functions: at runtime a message is one always. */
function judgeOptions(audited: Audited, node: CallExpression | NewExpression): Kind[] {
  const given = argumentTypes(audited, node)
    .flatMap(oneOf)
    .filter((type) => !isSchema(audited, type));
  return [...OPTIONS].flatMap(([name, kind]) =>
    given.some((type) => {
      const option = type.getProperty(name);
      return option !== undefined && mayBeCalled(audited.checker.getTypeOfSymbol(option));
    })
      ? [kind]
      : [],
  );
}

//#endregion
