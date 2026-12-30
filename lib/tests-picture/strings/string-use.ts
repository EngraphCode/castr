/**
 * Counts where source code works on text: every use of strings, by kind, as the type
 * checker sees it.
 *
 * A value that may be a string is taken for one: a method that `string | string[]` shares
 * is a use.
 *
 * Each use says on what basis it is counted. The first count made of Castr held the
 * `counted` ones alone, so the others are marked and that count can still be compared. A
 * measure that has to reach zero takes every basis: what words a diagnostic is decided by
 * names alone, and `catalogue` holds `log`.
 *
 * One expression may be more than one use: a regular expression that is written and tested
 * in one place counts twice.
 *
 * Comparing one whole text with another is no use, whether it asks if they are equal or which
 * comes first: `===`, `<`, `localeCompare` and `sort`. It finds no meaning in a part of a
 * text, and makes none.
 *
 * Not seen, on any basis:
 *
 * - text with no substitution, and text held in a field;
 * - a text property of a ts-morph node that is not given in a call that adds one;
 * - text passed as an `Iterable<string>`, an `ArrayLike<string>` or a structural type, and
 *   taken apart there;
 * - what is done to a value of type `any` other than by a method a string has: an index, a
 *   loop, a spread, or an addition whose other side is not a string;
 * - text taken apart by an object pattern, or given to a function that reads it and is not
 *   named here, such as `Object.values` or one of a library other than lodash;
 * - text made by a method this file does not name, such as one of a class of one's own;
 * - a string method that is not called where it is named, and lodash imported whole;
 * - a function of the compiler given text under another name than its own.
 */

import {
  forEachChild,
  isArrayBindingPattern,
  isArrayLiteralExpression,
  isBinaryExpression,
  isBlock,
  isCallExpression,
  isElementAccessExpression,
  isForOfStatement,
  isFunctionDeclaration,
  isIdentifier,
  isImportDeclaration,
  isMethodDeclaration,
  isNamedImports,
  isNewExpression,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isRegularExpressionLiteral,
  isSourceFile,
  isSpreadElement,
  isStringLiteral,
  isTemplateExpression,
  isThrowStatement,
  isVariableDeclaration,
  SyntaxKind,
  TypeFlags,
  type BinaryExpression,
  type CallExpression,
  type Node,
  type Program,
  type SourceFile,
  type Type,
  type TypeChecker,
} from 'typescript';

/**
 * - `S`: a string function of lodash, a method of a string, text made from another value, or
 *   a value or other text made from text by a function of the language
 * - `I`: access to the characters of a string, or the number of them
 * - `J`: an array joined into a string
 * - `R`: a regular expression
 * - `T`: a template with a substitution
 * - `C`: a concatenation, a chain of them being one
 * - `W`: a call to a ts-morph `CodeBlockWriter`
 * - `M`: text given to ts-morph, or to the compiler, as part of a node or to be read as code
 * - `G`: the text of a syntax node
 * - `Y`: a value written as JSON, or read from it
 */
type StringUseKind = 'S' | 'I' | 'J' | 'R' | 'T' | 'C' | 'W' | 'M' | 'G' | 'Y';

/**
 * - `counted`: the first count made of Castr held it
 * - `diagnostic`: it is named as if it words a diagnostic
 * - `wider`: the first count did not look for it
 */
type Basis = 'counted' | 'diagnostic' | 'wider';

export interface StringUse {
  readonly kind: StringUseKind;
  readonly basis: Basis;
  readonly name: string;
  readonly file: string;
  readonly line: number;
}

/** A use found, before it is known whether it words a diagnostic. */
interface Found {
  readonly kind: StringUseKind;
  readonly name: string;
  readonly wider?: true;
}

/** The kinds that can word a diagnostic, and so can be set apart. */
const WORDING: ReadonlySet<StringUseKind> = new Set(['J', 'T', 'C', 'Y']);

const LODASH_STRING_FUNCTIONS: ReadonlySet<string> = new Set([
  'split',
  'trim',
  'startsWith',
  'endsWith',
  'toLower',
  'toUpper',
  'snakeCase',
  'trimStart',
  'trimEnd',
  'includes',
  'words',
  'upperFirst',
  'lowerFirst',
  'startCase',
  'camelCase',
  'kebabCase',
  'capitalize',
  'replace',
  'padStart',
  'padEnd',
]);

const CHARACTER_METHODS: ReadonlySet<string> = new Set([
  'charCodeAt',
  'codePointAt',
  'charAt',
  'at',
]);

/** Methods of a string that neither read nor make text. */
const NEUTRAL_METHODS: ReadonlySet<string> = new Set(['localeCompare', 'toString', 'valueOf']);

/** Methods that make text from a value that is not text. */
const MAKING_METHODS: ReadonlySet<string> = new Set([
  'toString',
  'toLocaleString',
  'toFixed',
  'toExponential',
  'toPrecision',
  'toISOString',
  'toUTCString',
  'toDateString',
  'toTimeString',
  'toLocaleDateString',
  'toLocaleTimeString',
]);

const TEXT_PROPERTIES: ReadonlySet<string> = new Set([
  'initializer',
  'type',
  'statements',
  'returnType',
  'leadingTrivia',
  'docs',
]);

/** Functions of the language that make text from any value. */
const MAKING_FUNCTIONS: ReadonlySet<string> = new Set([
  'String',
  'String.fromCharCode',
  'String.fromCodePoint',
  'String.raw',
]);

/** Functions of the language that read the characters of the text they are given. */
const READING_FUNCTIONS: ReadonlySet<string> = new Set([
  'Number',
  'Number.parseFloat',
  'Number.parseInt',
  'BigInt',
  'parseFloat',
  'parseInt',
  'decodeURI',
  'decodeURIComponent',
  'encodeURI',
  'encodeURIComponent',
]);

/** Functions of the compiler that take text as code, or put it in code as it is. */
const CODE_FUNCTIONS: ReadonlySet<string> = new Set([
  'addSyntheticLeadingComment',
  'addSyntheticTrailingComment',
  'createScanner',
  'createSourceFile',
]);

const DIAGNOSTIC_NAME =
  /error|message|warn|log|issue|diagnos|describe|fail|reject|throw|reason|detail|hint/i;

const NOT_COUNTED =
  /\.test\.ts$|test-helpers|\/characterisation\/|-fixtures\.ts$|\/fixtures\/|__fixtures__|scalar-guard/;

/**
 * Whether the first count made of Castr held a file: TypeScript, and neither a test nor
 * named as what a test uses. The path is relative to the directory counted, with `/`
 * between its parts, so that where a checkout lies does not change the count.
 */
export function isCountedFile(relativePath: string): boolean {
  return relativePath.endsWith('.ts') && !NOT_COUNTED.test(`/${relativePath}`);
}

/** Whether a file is TypeScript source: any but a `.test.ts` file, whatever its name. */
export function isTypeScriptSource(path: string): boolean {
  return /\.(?:tsx?|[cm]ts)$/.test(path) && !path.endsWith('.test.ts');
}

/** How much of a type is text: every value of it, some, or none. */
type TextIn = 'all' | 'some' | 'none';

function textInType(type: Type, checker: TypeChecker): TextIn {
  if ((type.flags & TypeFlags.StringLike) !== 0) {
    return 'all';
  }
  if (type.isUnion()) {
    const parts = type.types
      .filter(({ flags }) => (flags & (TypeFlags.Undefined | TypeFlags.Null)) === 0)
      .map((part) => textInType(part, checker));
    if (parts.length > 0 && parts.every((part) => part === 'all')) {
      return 'all';
    }
    return parts.some((part) => part !== 'none') ? 'some' : 'none';
  }
  if (type.isIntersection()) {
    return type.types.some((part) => textInType(part, checker) !== 'none') ? 'all' : 'none';
  }
  const constraint =
    (type.flags & TypeFlags.Instantiable) === 0 ? undefined : checker.getBaseConstraintOfType(type);
  return constraint === undefined || constraint === type ? 'none' : textInType(constraint, checker);
}

function textIn(node: Node, checker: TypeChecker): TextIn {
  return textInType(checker.getTypeAtLocation(node), checker);
}

/** Whether an expression may be a string. */
function isString(node: Node, checker: TypeChecker): boolean {
  return textIn(node, checker) !== 'none';
}

/** Whether an expression may be anything, and a method of it is one that strings have. */
function isStringMethodOfAny(of: Node, name: string, checker: TypeChecker): boolean {
  return (
    (checker.getTypeAtLocation(of).flags & TypeFlags.Any) !== 0 &&
    checker.getApparentType(checker.getStringType()).getProperty(name) !== undefined
  );
}

function typeNameOf(node: Node, checker: TypeChecker): string {
  return checker.typeToString(checker.getTypeAtLocation(node));
}

/** Whether something around a node is named for, or raises, a diagnostic. */
function isInDiagnostic(node: Node): boolean {
  for (let around = node.parent; !isSourceFile(around); around = around.parent) {
    if (isThrowStatement(around)) {
      return true;
    }
    if (
      (isNewExpression(around) || isCallExpression(around)) &&
      DIAGNOSTIC_NAME.test(around.expression.getText())
    ) {
      return true;
    }
    if (
      (isPropertyAssignment(around) ||
        isVariableDeclaration(around) ||
        isFunctionDeclaration(around) ||
        isMethodDeclaration(around)) &&
      around.name !== undefined &&
      DIAGNOSTIC_NAME.test(around.name.getText())
    ) {
      return true;
    }
    if (isFunctionDeclaration(around)) {
      return false;
    }
  }
  return false;
}

/** The lodash functions a file imports, by the name it gives each. */
function lodashNamesIn(file: SourceFile): ReadonlyMap<string, string> {
  const names = new Map<string, string>();
  for (const statement of file.statements) {
    if (
      !isImportDeclaration(statement) ||
      !isStringLiteral(statement.moduleSpecifier) ||
      !statement.moduleSpecifier.text.startsWith('lodash')
    ) {
      continue;
    }
    const bindings = statement.importClause?.namedBindings;
    if (bindings !== undefined && isNamedImports(bindings)) {
      for (const { name, propertyName } of bindings.elements) {
        names.set(name.text, (propertyName ?? name).text);
      }
    }
  }
  return names;
}

function lodashUse(
  call: CallExpression,
  lodash: ReadonlyMap<string, string>,
  checker: TypeChecker,
): Found | undefined {
  const called = isIdentifier(call.expression) ? lodash.get(call.expression.text) : undefined;
  if (called === undefined) {
    return undefined;
  }
  const name = `lodash.${called}`;
  if (called === 'join') {
    return { kind: 'J', name };
  }
  const [first] = call.arguments;
  const ofText = called !== 'includes' || (first !== undefined && isString(first, checker));
  return LODASH_STRING_FUNCTIONS.has(called) && ofText ? { kind: 'S', name } : undefined;
}

/** Text made from another value, or read, by a function, and a regular expression made by one. */
function conversionUse(call: CallExpression, checker: TypeChecker): Found | undefined {
  const called = call.expression.getText();
  if (called === 'RegExp') {
    return { kind: 'R', name: called, wider: true };
  }
  const [first] = call.arguments;
  const reads = READING_FUNCTIONS.has(called) && first !== undefined && isString(first, checker);
  return reads || MAKING_FUNCTIONS.has(called)
    ? { kind: 'S', name: called, wider: true }
    : undefined;
}

/**
 * Text given to the compiler as code. Its factory prints a name as it is given, so that any code
 * may be in it. The text of a string literal is a value, and is written with its escapes.
 */
function compilerUse(call: CallExpression, checker: TypeChecker): Found | undefined {
  const { expression } = call;
  if (isIdentifier(expression) && CODE_FUNCTIONS.has(expression.text)) {
    return { kind: 'M', name: expression.text, wider: true };
  }
  if (
    !isPropertyAccessExpression(expression) ||
    expression.name.text === 'createStringLiteral' ||
    typeNameOf(expression.expression, checker) !== 'NodeFactory'
  ) {
    return undefined;
  }
  return call.arguments.some((given) => isString(given, checker))
    ? { kind: 'M', name: expression.name.text, wider: true }
    : undefined;
}

/** The methods that their own name, or `JSON` before it, is enough to know. */
function namedMethodUse(of: Node, name: string): Found | undefined {
  if (name === 'getText' || name === 'getFullText') {
    return { kind: 'G', name };
  }
  if (name === 'stringify' && of.getText() === 'JSON') {
    return { kind: 'Y', name: 'JSON.stringify' };
  }
  if (name === 'parse' && of.getText() === 'JSON') {
    return { kind: 'Y', name: 'JSON.parse', wider: true };
  }
  return undefined;
}

/** The methods that make text, and the methods of a string. */
function textMethodUse(of: Node, name: string, checker: TypeChecker): Found | undefined {
  if (MAKING_METHODS.has(name) && textIn(of, checker) !== 'all') {
    return { kind: 'S', name, wider: true };
  }
  if (NEUTRAL_METHODS.has(name)) {
    return undefined;
  }
  const kind = CHARACTER_METHODS.has(name) ? 'I' : 'S';
  if (isString(of, checker)) {
    return { kind, name };
  }
  return isStringMethodOfAny(of, name, checker) ? { kind, name, wider: true } : undefined;
}

/** A method call is at most one use: the first of these that it is. */
function methodUse(call: CallExpression, checker: TypeChecker): Found | undefined {
  if (!isPropertyAccessExpression(call.expression)) {
    return undefined;
  }
  const { expression: of } = call.expression;
  const name = call.expression.name.text;
  const named = namedMethodUse(of, name);
  if (named !== undefined) {
    return named;
  }
  if (name === 'test' || name === 'exec') {
    return typeNameOf(of, checker).includes('RegExp') ? { kind: 'R', name } : undefined;
  }
  if (name === 'join' && checker.isArrayLikeType(checker.getTypeAtLocation(of))) {
    return { kind: 'J', name };
  }
  const [first] = call.arguments;
  if (
    name === 'from' &&
    of.getText() === 'Array' &&
    first !== undefined &&
    isString(first, checker)
  ) {
    return { kind: 'I', name: 'Array.from' };
  }
  if (typeNameOf(of, checker).includes('CodeBlockWriter')) {
    return { kind: 'W', name };
  }
  if (name === 'addStatements') {
    return { kind: 'M', name };
  }
  return textMethodUse(of, name, checker);
}

function isAddition(node: Node): node is BinaryExpression {
  return isBinaryExpression(node) && node.operatorToken.kind === SyntaxKind.PlusToken;
}

/** Whether a node is a whole concatenation, and not one link of a longer one. */
function isConcatenation(node: Node, checker: TypeChecker): boolean {
  const joins =
    isAddition(node) ||
    (isBinaryExpression(node) && node.operatorToken.kind === SyntaxKind.PlusEqualsToken);
  return joins && isString(node, checker) && !isAddition(node.parent);
}

/** Whether a node is given, within one block, to a call that adds something to a file. */
function isInAddingCall(node: Node): boolean {
  for (let around = node.parent; !isSourceFile(around) && !isBlock(around);) {
    if (
      isCallExpression(around) &&
      isPropertyAccessExpression(around.expression) &&
      /^add[A-Z]/.test(around.expression.name.text)
    ) {
      return true;
    }
    around = around.parent;
  }
  return false;
}

function syntaxUse(node: Node, checker: TypeChecker): Found | undefined {
  if (
    isRegularExpressionLiteral(node) ||
    (isNewExpression(node) && node.expression.getText() === 'RegExp')
  ) {
    return { kind: 'R', name: 'regex' };
  }
  if (isForOfStatement(node) && isString(node.expression, checker)) {
    return { kind: 'I', name: 'for-of' };
  }
  if (isSpreadElement(node) && isString(node.expression, checker)) {
    return { kind: 'I', name: 'spread' };
  }
  if (isElementAccessExpression(node) && isString(node.expression, checker)) {
    return { kind: 'I', name: 'index' };
  }
  if (isTemplateExpression(node)) {
    return { kind: 'T', name: 'template' };
  }
  if (isConcatenation(node, checker)) {
    return { kind: 'C', name: 'concat' };
  }
  if (isPropertyAssignment(node)) {
    const name = node.name.getText();
    return TEXT_PROPERTIES.has(name) && isInAddingCall(node) ? { kind: 'M', name } : undefined;
  }
  return undefined;
}

/** Whether a node is a function of the language that makes text, handed on by its name. */
function isMakerHandedOn(node: Node): boolean {
  return (
    isIdentifier(node) &&
    node.text === 'String' &&
    isCallExpression(node.parent) &&
    node.parent.expression !== node
  );
}

/** A string taken apart without naming a character or a method, measured, or made an object. */
function widerSyntaxUse(node: Node, checker: TypeChecker): Found | undefined {
  if (isMakerHandedOn(node)) {
    return { kind: 'S', name: 'String', wider: true };
  }
  if (
    isPropertyAccessExpression(node) &&
    node.name.text === 'length' &&
    isString(node.expression, checker)
  ) {
    return { kind: 'I', name: 'length', wider: true };
  }
  if (isArrayBindingPattern(node) && isString(node, checker)) {
    return { kind: 'I', name: 'pattern', wider: true };
  }
  if (
    isBinaryExpression(node) &&
    node.operatorToken.kind === SyntaxKind.EqualsToken &&
    isArrayLiteralExpression(node.left) &&
    isString(node.right, checker)
  ) {
    return { kind: 'I', name: 'pattern', wider: true };
  }
  if (!isNewExpression(node)) {
    return undefined;
  }
  const made = node.expression.getText();
  if (made === 'String') {
    return { kind: 'S', name: 'new String', wider: true };
  }
  const [first] = node.arguments ?? [];
  return made === 'Set' && first !== undefined && isString(first, checker)
    ? { kind: 'I', name: 'new Set', wider: true }
    : undefined;
}

function basisOf({ kind, wider }: Found, node: Node): Basis {
  if (wider === true) {
    return 'wider';
  }
  return WORDING.has(kind) && isInDiagnostic(node) ? 'diagnostic' : 'counted';
}

function usesInFile(file: SourceFile, checker: TypeChecker): readonly StringUse[] {
  const lodash = lodashNamesIn(file);
  const uses: StringUse[] = [];
  const visit = (node: Node): void => {
    const found = isCallExpression(node)
      ? (lodashUse(node, lodash, checker) ??
        conversionUse(node, checker) ??
        compilerUse(node, checker) ??
        methodUse(node, checker))
      : (syntaxUse(node, checker) ?? widerSyntaxUse(node, checker));
    if (found !== undefined) {
      uses.push({
        kind: found.kind,
        basis: basisOf(found, node),
        name: found.name,
        file: file.fileName,
        line: file.getLineAndCharacterOfPosition(node.getStart()).line + 1,
      });
    }
    forEachChild(node, visit);
  };
  visit(file);
  return uses;
}

/** Every use of strings in the files, in the order written. The files are the program's. */
export function stringUsesIn(program: Program, files: readonly SourceFile[]): StringUse[] {
  const checker = program.getTypeChecker();
  return files.flatMap((file) => usesInFile(file, checker));
}

/** How many of the uses there are of each kind. */
export function totalsOf(uses: readonly StringUse[]): Record<StringUseKind, number> {
  const totals = { S: 0, I: 0, J: 0, R: 0, T: 0, C: 0, W: 0, M: 0, G: 0, Y: 0 };
  for (const { kind } of uses) {
    totals[kind] += 1;
  }
  return totals;
}
