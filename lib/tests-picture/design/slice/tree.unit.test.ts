/**
 * The syntax-tree helpers, held to what the compiler and the runtime make of their output.
 *
 * A value survives when the module it was printed into loads and exports it unchanged.
 * Loading matters: only a running module shows that `__proto__` is a key of the object and
 * not its prototype.
 */

import { describe, expect, it } from 'vitest';
import {
  ScriptTarget,
  createSourceFile,
  factory,
  isInterfaceDeclaration,
  isPropertySignature,
  isStringLiteral,
  transpileModule,
  type Expression,
  type Statement,
} from 'typescript';

import {
  callMethod,
  constant,
  exportedInterface,
  generatedName,
  identifier,
  importNamed,
  numberNode,
  objectNode,
  print,
  property,
  stringNode,
  valueNode,
} from './tree.js';

async function load(statements: readonly Statement[]): Promise<unknown> {
  const { outputText } = transpileModule(print(statements), {
    compilerOptions: { target: ScriptTarget.ESNext },
  });
  const address = `data:text/javascript,${encodeURIComponent(outputText)}`;
  const loaded: { readonly result?: unknown } = await import(address);
  return loaded.result;
}

async function roundTrip(value: Expression): Promise<unknown> {
  return load([constant(identifier('result'), value, 'exported')]);
}

describe('a value printed into a module', () => {
  it.each([
    ['quotes and backslashes', 'say "it\'s" `${here}` \\ there'],
    ['a newline', 'first\r\nsecond'],
    ['line and paragraph separators', 'first\u2028second\u2029third'],
  ])('keeps %s', async (_what, text) => {
    expect(await roundTrip(stringNode(text))).toBe(text);
  });

  it('keeps __proto__ as a key, at any depth', async () => {
    const value: unknown = await roundTrip(
      valueNode({ list: [JSON.parse('{"__proto__":{"a":null},"b":true}')] }),
    );

    expect(JSON.stringify(value)).toBe('{"list":[{"__proto__":{"a":null},"b":true}]}');
  });

  it('keeps numbers, their sign among them, and refuses what is not a finite number', async () => {
    const numbers = [0, -0, -1, -2.5, 0.1, 1e21, -5e-324];

    expect(await roundTrip(valueNode(numbers))).toStrictEqual(numbers);
    expect(() => numberNode(Number.NaN)).toThrow(TypeError);
    expect(() => numberNode(Number.NEGATIVE_INFINITY)).toThrow(TypeError);
  });
});

describe('a name in a module', () => {
  it.each([
    'error.BAD_REQUEST',
    'x = 1; y',
    ' x',
    'x/**/',
    '\\u0061',
    '1x',
    '',
    'class',
    'eval',
    'arguments',
  ])('is refused as an identifier when it is %j', (text) => {
    expect(() => identifier(text)).toThrow(TypeError);
  });

  it('is generated for each source name, which appears only as a key', async () => {
    const [first, second] = [generatedName(), generatedName()];

    expect(
      await load([
        constant(first, stringNode('one'), 'internal'),
        constant(second, stringNode('two'), 'internal'),
        constant(
          identifier('result'),
          objectNode([
            ['error.BAD_REQUEST', first],
            ['error-BAD_REQUEST', second],
          ]),
          'exported',
        ),
      ]),
    ).toStrictEqual({ 'error.BAD_REQUEST': 'one', 'error-BAD_REQUEST': 'two' });
  });

  it('is generated unlike every name the module already has, wherever that stands', async () => {
    const generated = generatedName();
    const fixed = [identifier('schema_1'), identifier('schema_3')] as const;

    expect(
      await load([
        constant(generated, stringNode('generated'), 'internal'),
        constant(fixed[0], stringNode('first'), 'internal'),
        constant(fixed[1], callMethod(stringNode('x'), 'concat', [fixed[0]]), 'internal'),
        constant(generatedName(), stringNode('another'), 'internal'),
        constant(
          identifier('result'),
          objectNode([
            ['generated', generated],
            ['first', fixed[0]],
            ['second', fixed[1]],
          ]),
          'exported',
        ),
      ]),
    ).toStrictEqual({ generated: 'generated', first: 'first', second: 'xfirst' });
  });

  it('can be imported and have its methods called, a reserved word among them', async () => {
    const posix = identifier('posix');

    expect(
      await load([
        importNamed(posix, 'node:path'),
        constant(
          identifier('result'),
          callMethod(posix, 'basename', [stringNode('/a/b')]),
          'exported',
        ),
      ]),
    ).toBe('b');
    expect(
      print([factory.createExpressionStatement(callMethod(identifier('z'), 'null', []))]),
    ).toBe('z.null();\n');
    expect(() => callMethod(posix, 'a.b', [])).toThrow(TypeError);
  });
});

describe('a property of a printed type', () => {
  it('keeps an awkward name, and says whether it is optional', () => {
    const names = ['error.BAD_REQUEST', '__proto__', 'a"b\n\u2028', '200'];
    const printed = print([
      exportedInterface(
        identifier('components'),
        names.map((name, index) =>
          property(
            name,
            factory.createLiteralTypeNode(stringNode(name)),
            index === 0 ? 'optional' : 'required',
          ),
        ),
      ),
    ]);
    const [declaration] = createSourceFile('read.ts', printed, ScriptTarget.ESNext).statements;
    const members =
      declaration !== undefined && isInterfaceDeclaration(declaration) ? declaration.members : [];

    expect(
      members
        .filter(isPropertySignature)
        .map(({ name, questionToken }) => [
          name !== undefined && isStringLiteral(name) ? name.text : undefined,
          questionToken !== undefined,
        ]),
    ).toStrictEqual(names.map((name, index) => [name, index === 0]));
  });
});
