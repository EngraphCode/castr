/**
 * Counts where source code works on text: every use of strings, by kind, as the type
 * checker sees it.
 *
 * A use that only words a diagnostic is marked, and is totalled apart. Whether it is one
 * is decided by names alone, so it is a convention and not a proof.
 *
 * One expression may be more than one use: a regular expression that is written and tested
 * in one place counts twice. Three things are not seen: text with no substitution, a text
 * property of a ts-morph node that is not given in a call that adds one, and text held in
 * a field.
 */

import {
  forEachChild,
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
 * - `S`: a string function of lodash, or a method of a string
 * - `I`: access to the characters of a string
 * - `J`: an array joined into a string
 * - `R`: a regular expression
 * - `T`: a template with a substitution
 * - `C`: a concatenation, a chain of them being one
 * - `W`: a call to a ts-morph `CodeBlockWriter`
 * - `M`: text given to ts-morph as part of a node
 * - `G`: the text of a syntax node
 * - `Y`: a value written as JSON
 */
type StringUseKind = 'S' | 'I' | 'J' | 'R' | 'T' | 'C' | 'W' | 'M' | 'G' | 'Y';

export interface StringUse {
  readonly kind: StringUseKind;
  /** The use words a diagnostic, so a total sets it apart from its kind. */
  readonly diagnostic: boolean;
  readonly name: string;
  readonly file: string;
  readonly line: number;
}

/** A use found, before it is known whether it words a diagnostic. */
interface Found {
  readonly kind: StringUseKind;
  readonly name: string;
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

const TEXT_PROPERTIES: ReadonlySet<string> = new Set([
  'initializer',
  'type',
  'statements',
  'returnType',
  'leadingTrivia',
  'docs',
]);

const DIAGNOSTIC_NAME =
  /error|message|warn|log|issue|diagnos|describe|fail|reject|throw|reason|detail|hint/i;

const NOT_COUNTED =
  /\.test\.ts$|test-helpers|\/characterisation\/|-fixtures\.ts$|\/fixtures\/|__fixtures__|scalar-guard/;

/**
 * Whether a file is source to count: TypeScript, and neither a test nor what a test uses.
 * The path is relative to the directory counted, with `/` between its parts, so that
 * where a checkout lies does not change the count.
 */
export function isCountedFile(relativePath: string): boolean {
  return relativePath.endsWith('.ts') && !NOT_COUNTED.test(`/${relativePath}`);
}

function isText(type: Type): boolean {
  const textual = TypeFlags.StringLike | TypeFlags.TemplateLiteral | TypeFlags.StringMapping;
  return (type.flags & textual) !== 0 || (type.isIntersection() && type.types.some(isText));
}

/** Whether an expression is a string wherever it is present at all. */
function isString(node: Node, checker: TypeChecker): boolean {
  const own = checker.getTypeAtLocation(node);
  const type =
    (own.flags & TypeFlags.TypeParameter) === 0
      ? own
      : (checker.getBaseConstraintOfType(own) ?? own);
  if (!type.isUnion()) {
    return isText(type);
  }
  const present = type.types.filter(
    ({ flags }) => (flags & (TypeFlags.Undefined | TypeFlags.Null)) === 0,
  );
  return present.length > 0 && present.every(isText);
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

/** A method call is at most one use: the first of these that it is. */
function methodUse(call: CallExpression, checker: TypeChecker): Found | undefined {
  if (!isPropertyAccessExpression(call.expression)) {
    return undefined;
  }
  const { expression: of } = call.expression;
  const name = call.expression.name.text;
  if (name === 'getText' || name === 'getFullText') {
    return { kind: 'G', name };
  }
  if (name === 'stringify' && of.getText() === 'JSON') {
    return { kind: 'Y', name: 'JSON.stringify' };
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
  if (!isString(of, checker) || NEUTRAL_METHODS.has(name)) {
    return undefined;
  }
  return { kind: CHARACTER_METHODS.has(name) ? 'I' : 'S', name };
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

function usesInFile(file: SourceFile, checker: TypeChecker): readonly StringUse[] {
  const lodash = lodashNamesIn(file);
  const uses: StringUse[] = [];
  const visit = (node: Node): void => {
    const found = isCallExpression(node)
      ? (lodashUse(node, lodash, checker) ?? methodUse(node, checker))
      : syntaxUse(node, checker);
    if (found !== undefined) {
      uses.push({
        ...found,
        diagnostic: WORDING.has(found.kind) && isInDiagnostic(node),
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

/** How many uses there are of each kind, and as `D` those that word a diagnostic. */
export function totalsOf(uses: readonly StringUse[]): Record<StringUseKind | 'D', number> {
  const totals = { S: 0, I: 0, J: 0, R: 0, T: 0, C: 0, W: 0, M: 0, G: 0, Y: 0, D: 0 };
  for (const { kind, diagnostic } of uses) {
    totals[diagnostic ? 'D' : kind] += 1;
  }
  return totals;
}
