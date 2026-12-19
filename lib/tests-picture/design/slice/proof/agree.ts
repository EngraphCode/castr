/**
 * The run every form is proved by: a document is read into the model, a Zod module and
 * types are written from it, both are compiled, and two proofs follow (SPEC-G-4).
 *
 * - `decide`: Ajv and the Zod module decide every sample alike. Ajv reads the raw document,
 *   so it owes nothing to the model.
 * - `objections`: the compiler finds the types of the Zod module and the written types to
 *   be one and the same, which assignability alone would not show.
 *
 * Each proof misses what the other finds. `broken` changes what was written, so that a
 * test can see its proof fail.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  createPrinter,
  createProgram,
  createSourceFile,
  factory,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
  isPropertyAccessExpression,
  isSourceFile,
  transform,
  visitEachChild,
  visitNode,
} from 'typescript';
import type { InterfaceDeclaration, Node, TypeElement, TypeNode } from 'typescript';
import * as z from 'zod';

import type { Shape } from '../../model.js';
import { definitionAt, faultsIn } from '../../root.js';
import type { Defined, Kind, Root, UseOf } from '../../root.js';
import { printMediaType } from '../grammar/media-type.js';
import { readOperation } from '../read/boundary.js';
import { readSchema } from '../read/schema.js';
import { readText } from '../read/source.js';
import type { Result } from '../result.js';
import { exportedInterface, identifier, print, property, stringNode } from '../tree.js';
import { unexpressible } from '../write/refusal.js';
import { writeType } from '../write/types/schema.js';
import type { Scope } from '../write/types/scope.js';
import { writeZodModule } from '../write/zod/module.js';

import { judge } from './samples.js';

/** A document's text, the model read from it, and the two modules written from that. */
export interface Compiled {
  readonly text: string;
  readonly operation: string;
  readonly root: Root;
  /** The Zod module. */
  readonly schemas: string;
  /** The types, each operation's by its name. */
  readonly types: string;
}

/** What the two validators made of the samples of one schema. */
interface Decided {
  readonly address: readonly string[];
  readonly accepted: number;
  readonly refused: number;
  readonly disagreements: readonly unknown[];
}

function given<T>(result: Result<T, unknown>, what: string): T {
  if (!result.ok) {
    throw new Error(`${what} was refused`, { cause: result.error });
  }
  return result.value;
}

//#region documents

const ONLY = 'only';

/** The text of a document whose components are these schemas, and that says little else. */
function documentOf(schemas: Readonly<Record<string, object>>): string {
  return JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'A small document', version: '1' },
    paths: { '/': { get: { operationId: ONLY, responses: { '200': { description: 'Done' } } } } },
    components: { schemas },
  });
}

/** Reads one operation of a document and its named schemas, changes that, and writes both modules. */
export function compile(
  text: string,
  operation: string,
  change: (root: Root) => Root = (root) => root,
): Compiled {
  const source = given(readText(text, 'json'), 'the text');
  const root = change(
    given(
      readOperation(source, operation, (node) => readSchema(node, source)),
      'the document',
    ),
  );
  const faults = faultsIn(root);
  if (faults.length > 0) {
    throw new Error('the document read does not hold together', { cause: faults });
  }
  const schemas = given(writeZodModule(root), 'the Zod module');
  return { text, operation, root, schemas, types: writeTypes(root) };
}

/** The same of a small document, which has these named schemas. */
export function compileSchemas(
  schemas: Readonly<Record<string, object>>,
  change?: (root: Root) => Root,
): Compiled {
  return compile(documentOf(schemas), ONLY, change);
}

//#endregion
//#region the types module

function held<K extends Kind>(root: Root, kind: K, { edge }: UseOf<K>): Defined<K> {
  const { target } = edge;
  const found = target.state === 'resolved' ? definitionAt(root, kind, target.to) : undefined;
  if (found === undefined) {
    throw new Error(`the root holds no such ${kind}`);
  }
  return found;
}

function members(entries: readonly (readonly [string, TypeNode])[]): TypeElement[] {
  return entries.map(([name, type]) => property(name, type, 'required'));
}

function literal(entries: readonly (readonly [string, TypeNode])[]): TypeNode {
  return factory.createTypeLiteralNode(members(entries));
}

const refer: Scope['refer'] = (to, at) => {
  const [step, ...deeper] = to.place;
  return step?.step === 'named' && deeper.length === 0
    ? {
        ok: true,
        value: factory.createIndexedAccessTypeNode(
          factory.createTypeReferenceNode(identifier('components')),
          factory.createLiteralTypeNode(stringNode(step.name)),
        ),
      }
    : unexpressible(at, 'references', 'the schema has no name');
};

function typeOf(shape: Shape, { id }: Pick<Defined<'shape'>, 'id'>): TypeNode {
  return given(writeType(shape, { definition: id, steps: [] }, refer), 'a type');
}

function componentTypes(root: Root): InterfaceDeclaration {
  const entries = root.definitions.shape.map((one) => {
    const [step] = one.id.place;
    if (step?.step !== 'named') {
      throw new Error('a schema has no name');
    }
    return [step.name, typeOf(one.is, one)] as const;
  });
  return exportedInterface(identifier('components'), members(entries));
}

function parameterTypes(root: Root, { is }: Defined<'operation'>): TypeNode {
  const used = is.parameters.map((use) => held(root, 'parameter', use));
  const locations = [...new Set(used.map((one) => one.is.location))];
  return literal(
    locations.map((location) => [
      location,
      literal(
        used
          .filter((one) => one.is.location === location)
          .map((one) => {
            if (one.is.carried.by !== 'shape') {
              throw new Error('a parameter has no shape');
            }
            return [one.is.name, typeOf(one.is.carried.shape, one)];
          }),
      ),
    ]),
  );
}

function responseTypes(root: Root, { is }: Defined<'operation'>): TypeNode {
  return literal(
    (is.responses ?? []).map(({ on, response }) => {
      if (on.status !== 'code') {
        throw new Error('a response has no code');
      }
      const content = held(root, 'response', response).is.content.map(({ range, media }) => {
        const one = held(root, 'media', media);
        if (one.is.whole === undefined) {
          throw new Error('a response has no shape');
        }
        return [printMediaType(range), typeOf(one.is.whole, one)] as const;
      });
      return [String(on.code), literal(content)];
    }),
  );
}

/** The types of a document, each operation's by its name. */
function writeTypes(root: Root): string {
  const ofEach = (write: (root: Root, operation: Defined<'operation'>) => TypeNode) =>
    members(root.definitions.operation.map((one) => [one.is.name ?? '', write(root, one)]));
  return print([
    componentTypes(root),
    exportedInterface(identifier('parameters'), ofEach(parameterTypes)),
    exportedInterface(identifier('responses'), ofEach(responseTypes)),
  ]);
}

//#endregion
//#region files

const TEMPORARY = join(import.meta.dirname, '../../../.tmp');

/** Does something with a folder that holds these files, and then removes it. */
async function withFiles<T>(
  files: Readonly<Record<string, string>>,
  use: (folder: string) => T | Promise<T>,
): Promise<T> {
  mkdirSync(TEMPORARY, { recursive: true });
  const folder = mkdtempSync(join(TEMPORARY, 'agree-'));
  try {
    for (const [name, text] of Object.entries(files)) {
      writeFileSync(join(folder, name), text);
    }
    return await use(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

//#endregion
//#region the proof by samples

/** What is at a path of keys in a value that was parsed or loaded. */
function under(value: unknown, ...keys: readonly string[]): unknown {
  return keys.reduce<unknown>((found, key) => {
    const entries = new Map(entriesOf(found));
    if (!entries.has(key)) {
      throw new Error(`nothing is at ${key}`, { cause: keys });
    }
    return entries.get(key);
  }, value);
}

function entriesOf(value: unknown): readonly (readonly [string, unknown])[] {
  return typeof value === 'object' && value !== null ? Object.entries(value) : [];
}

/** Each schema of the document as its text states it, with its address in the Zod module. */
function stated(
  source: unknown,
  operation: string,
): readonly (readonly [readonly string[], unknown])[] {
  const found = entriesOf(under(source, 'paths'))
    .flatMap(([, item]) => entriesOf(item).map(([, one]) => one))
    .find((one) => new Map(entriesOf(one)).get('operationId') === operation);
  const its = new Map(entriesOf(found));
  return [
    ...entriesOf(under(source, 'components', 'schemas')).map(
      ([name, schema]) => [['components', name], schema] as const,
    ),
    ...entriesOf(its.get('parameters')).map(([, one]) => {
      const place = [under(one, 'in'), under(one, 'name')].map(String);
      return [['operations', operation, 'parameters', ...place], under(one, 'schema')] as const;
    }),
    ...entriesOf(its.get('responses')).flatMap(([status, response]) =>
      entriesOf(new Map(entriesOf(response)).get('content')).map(
        ([media, one]) =>
          [['operations', operation, 'responses', status, media], under(one, 'schema')] as const,
      ),
    ),
  ];
}

/** The schema at an address of a loaded Zod module. */
function schemaAt(module: unknown, address: readonly string[]): z.ZodType {
  const schema = under(module, ...address);
  if (!(schema instanceof z.ZodType)) {
    throw new TypeError('no schema is at this address', { cause: address });
  }
  return schema;
}

/** The written Zod module, run. */
export async function load(schemas: string): Promise<unknown> {
  return withFiles(
    { 'schemas.mjs': schemas },
    async (folder): Promise<unknown> => import(pathToFileURL(join(folder, 'schemas.mjs')).href),
  );
}

/** One schema of a written Zod module, for a value that no sample holds. */
export async function validatorAt(
  { schemas }: Pick<Compiled, 'schemas'>,
  ...address: readonly string[]
): Promise<z.ZodType> {
  return schemaAt(await load(schemas), address);
}

/** Decides every sample of one schema both ways. What Zod accepts it must also leave alone. */
function decideOne(
  module: unknown,
  address: readonly string[],
  schema: unknown,
  components: unknown,
): Decided {
  const validator = schemaAt(module, address);
  const { samples } = judge(schema, components);
  const accepted = samples.filter((sample) => sample.accepted).length;
  const disagreements = samples.flatMap(({ value, accepted: byAjv }) => {
    const { success: byZod, data } = validator.safeParse(value);
    const agree = byAjv === byZod && (!byZod || isDeepStrictEqual(data, value));
    return agree ? [] : [{ address, value, byAjv, byZod, data }];
  });
  return { address, accepted, refused: samples.length - accepted, disagreements };
}

/**
 * Decides every sample of every schema of a document, by Ajv and by a Zod module, which is
 * the one written from it unless a test gives another.
 */
export async function decide(
  { text, operation, schemas: written }: Compiled,
  schemas = written,
): Promise<readonly Decided[]> {
  const module = await load(schemas);
  const source: unknown = JSON.parse(text);
  const components = under(source, 'components', 'schemas');
  return stated(source, operation).map(([address, schema]) =>
    decideOne(module, address, schema, components),
  );
}

/** Every value the two validators do not decide alike. */
export function disagreementsIn(decided: readonly Decided[]): readonly unknown[] {
  return decided.flatMap(({ disagreements }) => disagreements);
}

/** Prints how many samples of each schema were accepted, refused and disagreed on. */
export function report(decided: readonly Decided[]): void {
  console.table(
    decided.map(({ address, accepted, refused, disagreements }) => ({
      schema: address.join(' '),
      accepted,
      refused,
      disagreements: disagreements.length,
    })),
  );
}

//#endregion
//#region the proof by the compiler

/**
 * Compares the two modules address by address. `Failing` is the addresses where they
 * differ, so that the compiler's message names each. An address one module lacks differs.
 */
const CHECK = `
import type * as z from 'zod';
import type * as schemas from './schemas';
import type * as types from './types';

type Assignable<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type IsAny<T> = 0 extends 1 & T ? true : false;

type Agrees<S extends z.ZodType, T> = [
  Assignable<z.input<S>, T>,
  Assignable<z.output<S>, T>,
  Same<z.input<S>, T>,
  Same<z.output<S>, T>,
  IsAny<T>,
] extends [true, true, true, true, false] ? true : false;

type Name<K> = K extends string | number ? K : 'unnamed';
type Failing<S, T, At extends string> = S extends z.ZodType
  ? (Agrees<S, T> extends true ? never : At)
  : {
      [K in keyof S | keyof T]: K extends keyof S & keyof T
        ? Failing<S[K], T[K], \`\${At} \${Name<K>}\`>
        : \`\${At} \${Name<K>} in one module only\`;
    }[keyof S | keyof T];

/** What the Zod module holds of each operation, by the operation's name as the types are. */
type Operations = typeof schemas.operations;
type Of<K extends 'parameters' | 'responses'> = { [O in keyof Operations]: Operations[O][K] };

declare const failing:
  | Failing<typeof schemas.components, types.components, 'components'>
  | Failing<Of<'parameters'>, types.parameters, 'parameters'>
  | Failing<Of<'responses'>, types.responses, 'responses'>;
export const none: never = failing;
`;

/**
 * What the compiler objects to when it compares the types of a Zod module with written
 * types. The modules are those written from the document unless a test gives others.
 */
export async function objections(
  modules: Pick<Compiled, 'schemas' | 'types'>,
  exactOptionalPropertyTypes: boolean,
): Promise<readonly string[]> {
  const files = { 'schemas.ts': modules.schemas, 'types.ts': modules.types, 'check.ts': CHECK };
  return withFiles(files, (folder) => {
    const program = createProgram(
      Object.keys(files).map((name) => join(folder, name)),
      {
        strict: true,
        exactOptionalPropertyTypes,
        noEmit: true,
        target: ScriptTarget.ESNext,
        lib: ['lib.esnext.d.ts'],
        module: ModuleKind.ESNext,
        moduleResolution: ModuleResolutionKind.Bundler,
        types: [],
        skipLibCheck: true,
      },
    );
    return getPreEmitDiagnostics(program).map(({ messageText }) =>
      flattenDiagnosticMessageText(messageText, ' '),
    );
  });
}

/** Both compiler modes a written type must be right in, for `describe.each`. */
export const MODES = [
  ['with exactOptionalPropertyTypes', true],
  ['without exactOptionalPropertyTypes', false],
] as const;

//#endregion
//#region breaking what was written

/** A change to a syntax tree: what stands in place of a node, or nothing. */
export type Change = (node: Node) => Node | undefined;

/** A written module with some of its syntax tree changed, or an error where none of it was. */
export function broken(text: string, change: Change): string {
  let changes = 0;
  const { transformed } = transform(
    createSourceFile('broken.ts', text, ScriptTarget.ESNext, true),
    [
      (context) => (file) => {
        const visit = (node: Node): Node => {
          const other = change(node);
          changes += other === undefined ? 0 : 1;
          return visitEachChild(other ?? node, visit, context);
        };
        return visitNode(file, visit, isSourceFile);
      },
    ],
  );
  const [file] = transformed;
  if (changes === 0 || file === undefined) {
    throw new Error('the break changed nothing');
  }
  // `print` of `tree.ts` takes made nodes only: it prints a parsed one by its old positions.
  return createPrinter().printFile(file);
}

/** One Zod builder or method in place of another. */
export function callInstead(from: string, to: string): Change {
  return (node) =>
    isPropertyAccessExpression(node) && node.name.text === from
      ? factory.createPropertyAccessExpression(node.expression, factory.createIdentifier(to))
      : undefined;
}

//#endregion
