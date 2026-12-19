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

/** The types a fact is planted in, each with where it is declared. */
const PLANTED_IN = {
  Field: 'object',
  Bound: 'number',
  ObjectPart: 'object',
  ArrayPart: 'array',
  some: 'shape',
  Use: 'use',
  Styled: 'styled',
  StringFormat: 'format',
  NumberFormat: 'format',
  Edge: 'edge',
  Step: 'step',
  Carried: 'carried',
  Said: 'said',
  ByKind: 'by-kind',
  ByKey: 'by-key',
  KeyedBranch: 'by-key',
  Discriminator: 'discriminator',
  PathItem: 'path-item',
  Operation: 'operation',
  Parameter: 'parameter',
  Header: 'header',
  Body: 'body',
  Media: 'media',
  Response: 'response',
  Example: 'example',
  Follow: 'follow',
  Callback: 'callback',
  Scheme: 'scheme',
  Tag: 'tag',
} as const;

export type PlantedIn = keyof typeof PLANTED_IN;

/** Who objects to what is planted: the files with an objection, by what it names. */
export interface Objections {
  /** The files with an objection that names the fact planted in a type. */
  readonly to: (planted: PlantedIn) => readonly string[];
  /** The files with any objection. */
  readonly files: readonly string[];
}

function factOf(planted: PlantedIn): string {
  return `plantedIn${planted}`;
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
    `${HERE}{root,canonical,evaluate,closures,number-formats,string-formats}.ts`,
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

/** The bodies a type is declared by: one, or that of each member where it is a union. */
function bodiesOf(project: Project, planted: PlantedIn): readonly TypeElementMemberedNode[] {
  const file = typesFile(project, PLANTED_IN[planted]);
  if (planted === 'some') {
    return membersOf(file, 'Shape').filter((member) =>
      member.getProperty('kind')?.getTypeNode()?.getText().includes("'some'"),
    );
  }
  // A header is its carrier and no more, so the fact is given to it alone by extending that.
  if (planted === 'Header') {
    file.getTypeAliasOrThrow('Header').remove();
    return [file.addInterface({ name: 'Header', isExported: true, extends: ['Carrier'] })];
  }
  const declared = file.getInterface(planted);
  return declared === undefined ? membersOf(file, planted) : [declared];
}

/** The members of a union that are written as objects in place. */
function membersOf(file: SourceFile, union: string): readonly TypeLiteralNode[] {
  const type = file.getTypeAliasOrThrow(union).getTypeNodeOrThrow();
  return type
    .asKindOrThrow(SyntaxKind.UnionType)
    .getTypeNodes()
    .filter((member) => Node.isTypeLiteral(member));
}

function textOf(one: Diagnostic): string {
  return ts.flattenDiagnosticMessageText(one.compilerObject.messageText, '\n');
}

function fileOf(one: Diagnostic): string {
  return (one.getSourceFile()?.getFilePath() ?? '').replace(HERE, '');
}

function objectionsIn(diagnostics: readonly Diagnostic[]): Objections {
  const found = diagnostics.map((one) => ({ file: fileOf(one), text: textOf(one) }));
  return {
    to: (planted) => {
      const named = new RegExp(`\\b${factOf(planted)}\\b`);
      return [...new Set(found.filter(({ text }) => named.test(text)).map(({ file }) => file))];
    },
    files: [...new Set(found.map(({ file }) => file))],
  };
}

/** What the compiler says of the prototype as it is. */
export function asItIs(): Objections {
  return objectionsIn(prototype().getPreEmitDiagnostics());
}

function plant(project: Project, planted: PlantedIn, presence: 'optional' | 'required'): void {
  for (const body of bodiesOf(project, planted)) {
    body.addProperty({
      name: factOf(planted),
      type: 'true',
      isReadonly: true,
      hasQuestionToken: presence === 'optional',
    });
  }
}

function plantedTypes(): readonly PlantedIn[] {
  return Object.keys(PLANTED_IN).filter((name): name is PlantedIn => name in PLANTED_IN);
}

/**
 * What it says with a fact in each of the types, all at once. A value may leave the fact
 * out, so only who reads the value can object.
 */
export function withFacts(): Objections {
  const project = prototype();
  for (const planted of plantedTypes()) {
    plant(project, planted, 'optional');
  }
  return objectionsIn(project.getPreEmitDiagnostics());
}

/**
 * The files that make a value of a type and object to a fact that each value must state.
 * One type at a time: a value that lacks two facts is often told of one of them.
 */
export function makersWithoutFact(planted: PlantedIn): readonly string[] {
  const project = prototype();
  plant(project, planted, 'required');
  const readers = project.getSourceFiles(`${HERE}slice/read/*.ts`);
  return objectionsIn(readers.flatMap((file) => file.getPreEmitDiagnostics())).to(planted);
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
