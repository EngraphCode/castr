/**
 * Syntax-tree helpers for the writers, and the one call that prints a module.
 *
 * Only what can go wrong, or what both writers repeat, is wrapped here: a writer calls
 * the compiler's factory for the rest. Code is never built as text, so nothing a source
 * document says can become code.
 */

import {
  LanguageVariant,
  NewLineKind,
  NodeFlags,
  ScriptTarget,
  SyntaxKind,
  createPrinter,
  createScanner,
  createSourceFile,
  factory,
  type Expression,
  type Identifier,
  type InterfaceDeclaration,
  type ImportDeclaration,
  type PropertyName,
  type PropertySignature,
  type Statement,
  type StringLiteral,
  type TypeElement,
  type TypeNode,
  type VariableStatement,
} from 'typescript';

import type { JsonValue } from '../../refusals/judge.js';

/** The kind of the one token a text is, or `undefined` when it is not exactly one name. */
function nameKind(text: string): SyntaxKind | undefined {
  const scanner = createScanner(ScriptTarget.ESNext, false, LanguageVariant.Standard, text);
  const kind = scanner.scan();
  const isName =
    kind === SyntaxKind.Identifier ||
    (kind >= SyntaxKind.FirstKeyword && kind <= SyntaxKind.LastKeyword);
  return isName && scanner.getTokenValue() === text ? kind : undefined;
}

/**
 * A name the writer itself chose, such as `z`. The factory prints any text it is given as
 * an identifier, so text that is not one is refused here, and so is every keyword.
 *
 * @throws TypeError when the text is not an identifier
 */
export function identifier(text: string): Identifier {
  if (nameKind(text) !== SyntaxKind.Identifier) {
    throw new TypeError('not an identifier', { cause: text });
  }
  return factory.createIdentifier(text);
}

/**
 * A new name, unlike any other in the module it is printed in. Use the same node where
 * the name is declared and wherever it is used. It takes no source name on purpose: a
 * source name need not be an identifier, and appears only as the key of an object.
 */
export function generatedName(): Identifier {
  return factory.createUniqueName('schema');
}

export function stringNode(text: string): StringLiteral {
  return factory.createStringLiteral(text);
}

/**
 * A number, its sign written as an operator because a literal has none.
 *
 * @throws TypeError when the number is not finite
 */
export function numberNode(value: number): Expression {
  if (!Number.isFinite(value)) {
    throw new TypeError('not a finite number', { cause: value });
  }
  const magnitude = factory.createNumericLiteral(Math.abs(value));
  return value < 0 || Object.is(value, -0)
    ? factory.createPrefixUnaryExpression(SyntaxKind.MinusToken, magnitude)
    : magnitude;
}

/** A plain `__proto__` key would set the prototype; a computed one is a key like any other. */
function keyNode(key: string): PropertyName {
  return key === '__proto__'
    ? factory.createComputedPropertyName(stringNode(key))
    : stringNode(key);
}

export function objectNode(entries: readonly (readonly [string, Expression])[]): Expression {
  return factory.createObjectLiteralExpression(
    entries.map(([key, value]) => factory.createPropertyAssignment(keyNode(key), value)),
    true,
  );
}

/** A JSON value as the expression that makes it. */
export function valueNode(value: JsonValue): Expression {
  if (value === null) {
    return factory.createNull();
  }
  if (typeof value === 'string') {
    return stringNode(value);
  }
  if (typeof value === 'number') {
    return numberNode(value);
  }
  if (typeof value === 'boolean') {
    return value ? factory.createTrue() : factory.createFalse();
  }
  return Array.isArray(value)
    ? factory.createArrayLiteralExpression(value.map(valueNode))
    : objectNode(Object.entries(value).map(([key, member]) => [key, valueNode(member)]));
}

/**
 * A call of a method the writer chose. A keyword is a good method name: `z.null()`.
 *
 * @throws TypeError when the method is not a name
 */
export function callMethod(
  target: Expression,
  method: string,
  args: readonly Expression[],
): Expression {
  if (nameKind(method) === undefined) {
    throw new TypeError('not a method name', { cause: method });
  }
  return factory.createCallExpression(
    factory.createPropertyAccessExpression(target, method),
    undefined,
    args,
  );
}

export function constant(
  name: Identifier,
  value: Expression,
  visibility: 'exported' | 'internal',
): VariableStatement {
  return factory.createVariableStatement(
    visibility === 'exported' ? [factory.createModifier(SyntaxKind.ExportKeyword)] : undefined,
    factory.createVariableDeclarationList(
      [factory.createVariableDeclaration(name, undefined, undefined, value)],
      NodeFlags.Const,
    ),
  );
}

export function importNamed(name: Identifier, from: string): ImportDeclaration {
  return factory.createImportDeclaration(
    undefined,
    factory.createImportClause(
      undefined,
      undefined,
      factory.createNamedImports([factory.createImportSpecifier(false, undefined, name)]),
    ),
    stringNode(from),
  );
}

/** A property of a type. Its name is always a string literal, so any source name will do. */
export function property(
  name: string,
  type: TypeNode,
  presence: 'required' | 'optional',
): PropertySignature {
  return factory.createPropertySignature(
    undefined,
    stringNode(name),
    presence === 'optional' ? factory.createToken(SyntaxKind.QuestionToken) : undefined,
    type,
  );
}

export function exportedInterface(
  name: Identifier,
  members: readonly TypeElement[],
): InterfaceDeclaration {
  return factory.createInterfaceDeclaration(
    [factory.createModifier(SyntaxKind.ExportKeyword)],
    name,
    undefined,
    undefined,
    members,
  );
}

/**
 * The text of a whole module. The statements go into a parsed empty file because the
 * printer needs a parsed file's table of names to resolve generated ones.
 */
export function print(statements: readonly Statement[]): string {
  const empty = createSourceFile('module.ts', '', ScriptTarget.ESNext);
  return createPrinter({ newLine: NewLineKind.LineFeed }).printFile(
    factory.updateSourceFile(empty, statements),
  );
}
