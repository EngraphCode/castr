/**
 * Facts planted in the model's types, in memory, to see who does not compile for them.
 *
 * A fact is a field of a name that nothing else has, so that an objection that names it is
 * an objection to it. A kind is one more member of a union, and is planted alone, because
 * the compiler does not always name the member a function is missing.
 */

import { fileURLToPath } from 'node:url';

import { ModuleKind, ModuleResolutionKind, Node, Project, SyntaxKind, ts } from 'ts-morph';
import type {
  DefaultClause,
  Diagnostic,
  SourceFile,
  TypeElementMemberedNode,
  TypeLiteralNode,
} from 'ts-morph';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const LIB = fileURLToPath(new URL('../../', import.meta.url));

/** A type written with fields, in which a fact can be planted: where it is, and its body. */
interface Body {
  /** `Field`, `Shape[when]`, `ObjectPart.count`: the type, and the way to the body in it. */
  readonly name: string;
  /** The types and bodies it is in, the outermost first: `Scheme`, then `Scheme.by`. */
  readonly owners: readonly string[];
  readonly at: TypeElementMemberedNode;
  /** Which member of a union it is, from 0. The compiler names one member of a union. */
  readonly member: number;
}

/** Who objects to what is planted: the files with an objection, by what it names. */
export interface Objections {
  /** The files with an objection that names the fact planted in a body. */
  readonly to: (planted: string) => readonly string[];
  /** The files with any objection. */
  readonly files: readonly string[];
}

/** The prototype: its types, and everything that reads or makes a value of them. */
function prototype(): Project {
  const project = new Project({
    tsConfigFilePath: `${LIB}tsconfig.lint.json`,
    compilerOptions: {
      types: ['node'],
      // ts-morph does not see that the package is of modules, so it is told.
      module: ModuleKind.ESNext,
      moduleResolution: ModuleResolutionKind.Bundler,
    },
    skipAddingFilesFromTsConfig: true,
  });
  project.addSourceFilesAtPaths([
    `${HERE}{root,canonical,canonical-root,evaluate,closures,number-formats,string-formats}.ts`,
    `${HERE}types/**/*.ts`,
    `${HERE}slice/**/*.ts`,
    `!${HERE}**/*.test.ts`,
    `!${HERE}slice/proof/**`,
    `!${HERE}slice/write/zod/by-hand.ts`,
  ]);
  return project;
}

function typesFile(project: Project, name: string): SourceFile {
  return project.getSourceFileOrThrow(`${HERE}types/${name}.ts`);
}

/**
 * What tells a member of a union from the others: the first of its fields that is of literals.
 * Where those have a type of their own, its name stands for them.
 */
function tagOf(member: TypeLiteralNode): string | undefined {
  for (const property of member.getProperties()) {
    const type = property.getType();
    const each = type.isUnion() ? type.getUnionTypes() : [type];
    if (each.every((one) => one.isStringLiteral())) {
      const written = property.getTypeNode();
      if (Node.isTypeReference(written)) {
        return written.getText();
      }
      const said = each.map((one) => String(one.getLiteralValue()));
      return said.sort().join('|');
    }
  }
  return undefined;
}

function bodiesInFields(
  at: TypeElementMemberedNode,
  name: string,
  owners: readonly string[],
): readonly Body[] {
  return at
    .getProperties()
    .flatMap((one) =>
      bodiesIn(one.getTypeNodeOrThrow(), `${name}.${one.getName()}`, [...owners, name]),
    );
}

/** A member taken out of a union by its tag is written as a body, and is not one. */
function isFilter(type: Node): boolean {
  return (
    Node.isTypeReference(type) && ['Exclude', 'Extract'].includes(type.getTypeName().getText())
  );
}

/** Every body written in a type, at any depth: in a list, a map, a union or a field of another. */
function bodiesIn(type: Node, name: string, owners: readonly string[]): readonly Body[] {
  if (isFilter(type)) {
    return [];
  }
  if (!Node.isTypeLiteral(type)) {
    return type.forEachChildAsArray().flatMap((inner) => bodiesIn(inner, name, owners));
  }
  const union = type.getParentIfKind(SyntaxKind.UnionType);
  const tag = union === undefined ? undefined : tagOf(type);
  const own = tag === undefined ? name : `${name}[${tag}]`;
  const around = tag === undefined ? owners : [...owners, name];
  const member = union === undefined ? 0 : union.getTypeNodes().indexOf(type);
  return [{ name: own, owners: around, at: type, member }, ...bodiesInFields(type, own, around)];
}

/**
 * A type that is another under its own name, as a header is what carries its value, is made
 * one that extends the other, so that a fact is given to it alone.
 */
function tellApart(file: SourceFile): void {
  for (const alias of file.getTypeAliases()) {
    const type = alias.getTypeNodeOrThrow();
    const [declared] = type.getType().getSymbol()?.getDeclarations() ?? [];
    const isOurs = declared?.getSourceFile().getFilePath().startsWith(HERE) === true;
    if (isOurs && Node.isTypeReference(type) && Node.isInterfaceDeclaration(declared)) {
      const [name, other] = [alias.getName(), type.getText()];
      alias.remove();
      file.addInterface({ name, isExported: true, extends: [other] });
    }
  }
}

/** Every body of the model's types, found by going through the files that hold them. */
function bodiesOf(project: Project): readonly Body[] {
  const files = project.getSourceFiles(`${HERE}types/*.ts`);
  files.forEach(tellApart);
  return files.flatMap((file) => [
    ...file.getInterfaces().flatMap((one) => {
      const name = one.getName();
      return [{ name, owners: [], at: one, member: 0 }, ...bodiesInFields(one, name, [])];
    }),
    ...file
      .getTypeAliases()
      .flatMap((one) => bodiesIn(one.getTypeNodeOrThrow(), one.getName(), [])),
  ]);
}

function textOf(one: Diagnostic): string {
  return ts.flattenDiagnosticMessageText(one.compilerObject.messageText, '\n');
}

function fileOf(one: Diagnostic): string {
  return (one.getSourceFile()?.getFilePath() ?? '').replace(HERE, '');
}

function objectionsIn(
  diagnostics: readonly Diagnostic[],
  facts: ReadonlyMap<string, string> = new Map(),
): Objections {
  const found = diagnostics.map((one) => ({ file: fileOf(one), text: textOf(one) }));
  return {
    to: (planted) => {
      const named = new RegExp(`\\b${facts.get(planted) ?? planted}\\b`);
      return [...new Set(found.filter(({ text }) => named.test(text)).map(({ file }) => file))];
    },
    files: [...new Set(found.map(({ file }) => file))],
  };
}

/** What the compiler says of the prototype as it is. */
export function asItIs(): Objections {
  return objectionsIn(prototype().getPreEmitDiagnostics());
}

/** Plants a fact in each of these bodies, and says what each is called. */
function planted(
  bodies: readonly Body[],
  presence: 'optional' | 'required',
): ReadonlyMap<string, string> {
  const facts = new Map<string, string>();
  bodies.forEach(({ name, at }, index) => {
    const fact = `planted${index}`;
    facts.set(name, fact);
    at.addProperty({
      name: fact,
      type: 'true',
      isReadonly: true,
      hasQuestionToken: presence === 'optional',
    });
  });
  return facts;
}

/** A body a fact was planted in, and the files that object to it. */
export interface Planted {
  readonly name: string;
  readonly owners: readonly string[];
  readonly files: readonly string[];
}

/**
 * Who objects to a fact in each body of the model's types. A value may leave the fact out,
 * so only who reads the value can object. The first member of every union is given one at
 * once, then every second, so that no objection to one hides that to another.
 */
export function withFacts(): readonly Planted[] {
  const project = prototype();
  const all = bodiesOf(project);
  const last = Math.max(...all.map(({ member }) => member));
  return Array.from({ length: last + 1 }, (_, member) => {
    const bodies = all.filter((one) => one.member === member);
    const facts = planted(bodies, 'optional');
    const said = objectionsIn(project.getPreEmitDiagnostics(), facts);
    bodies.forEach(({ name, at }) => {
      at.getPropertyOrThrow(facts.get(name) ?? name).remove();
    });
    return bodies.map(({ name, owners }) => ({ name, owners, files: said.to(name) }));
  }).flat();
}

/**
 * The files that make a value of a type and object to a fact that each value must state. Of
 * a union, each member is given it. One type at a time: a value that lacks two facts is
 * often told of one of them.
 */
export function makersWithoutFact(type: string): readonly string[] {
  const project = prototype();
  const all = bodiesOf(project);
  const own = all.filter(({ name }) => name === type);
  const bodies = own.length > 0 ? own : all.filter(({ owners }) => owners.at(-1) === type);
  const facts = planted(bodies, 'required');
  const readers = project.getSourceFiles(`${HERE}slice/read/*.ts`);
  const said = objectionsIn(
    readers.flatMap((file) => file.getPreEmitDiagnostics()),
    facts,
  );
  return bodies.flatMap(({ name }) => said.to(name));
}

/** What it says with one more kind of shape. */
export function withAnotherKindOfShape(): Objections {
  const project = prototype();
  const shape = typesFile(project, 'shape').getTypeAliasOrThrow('Shape');
  shape.setType(`${shape.getTypeNodeOrThrow().getText()} | { readonly kind: 'planted' }`);
  return objectionsIn(project.getPreEmitDiagnostics());
}

/**
 * The files in which a `default` takes every kind of a union that no case names. A switch
 * over any text, or over another library's numbers, has no list of kinds of ours to miss.
 */
export function defaultsThatHideAKind(): readonly string[] {
  const hiding = prototype()
    .getSourceFiles()
    .filter((file) => file.getDescendantsOfKind(SyntaxKind.DefaultClause).some(hidesAKind));
  return hiding.map((file) => file.getFilePath().replace(HERE, ''));
}

function hidesAKind(clause: DefaultClause): boolean {
  const { parent } = clause.compilerNode;
  const checker = clause.getProject().getTypeChecker().compilerObject;
  const over = checker.getTypeAtLocation(parent.parent.expression);
  return over.isUnion() && over.types.every((one) => one.isStringLiteral());
}
