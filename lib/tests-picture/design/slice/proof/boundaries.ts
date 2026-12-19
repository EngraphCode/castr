/**
 * The boundaries of an API, walked in the raw JSON of its document and found again in what
 * was written from it.
 *
 * The walk is a second reading, made to be compared with: it takes what `JSON.parse` gives
 * and uses nothing of the reader. Each output says some of the facts and not others, so each
 * is compared with the walk by the facts it says, whole and for every operation:
 *
 * - the module of types, as the compiler understands it: all but how a value is written as
 *   text, and security;
 * - the Zod module, as it loads: the addresses of its schemas, and so nothing of what is
 *   required;
 * - the definitions of endpoints: all but which schema stands at a status.
 */

import { isDeepStrictEqual } from 'node:util';

import {
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
  SymbolFlags,
  TypeFlags,
  createProgram,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
} from 'typescript';
import type { Node, Type, TypeChecker } from 'typescript';
import * as z from 'zod';

import { isJsonObject, membersOf } from '../../../rows/json.js';
import type { Endpoint } from '../write/endpoints/module.js';

/** How a value is written as text, with whether it must be there. */
interface Carried {
  readonly required: boolean;
  readonly style: string;
  readonly explode: boolean;
  readonly reserved: boolean;
}

/** The named schema each media type refers to, or nothing for a schema of its own. */
type Content = ReadonlyMap<string, string | undefined>;

interface Answer {
  readonly content: Content;
  readonly headers: ReadonlyMap<string, Carried>;
}

/** One operation, as the JSON states it. A map has no order, so order is not compared. */
export interface Stated {
  readonly path: string;
  readonly method: string;
  /** Its `operationId`, or where it has none its method and path, for a test to say. */
  readonly name: string;
  /** By where they are, and there by name. */
  readonly parameters: ReadonlyMap<string, ReadonlyMap<string, Carried>>;
  readonly body: { readonly required: boolean; readonly content: Content } | undefined;
  /** Whether it states its responses at all. One that does not has no statuses. */
  readonly statesResponses: boolean;
  readonly statuses: ReadonlyMap<string, Answer>;
  /** Any one of these, and all the schemes of that one. */
  readonly security: readonly ReadonlyMap<string, unknown>[];
}

/** The facts of one operation that an output says, in a form of the output's own. */
interface Seen {
  /** As `Stated` has it. */
  readonly name: string;
  readonly facts: unknown;
}

/** What an output says of every operation, and what it would say of one that is stated. */
export interface Output {
  readonly seen: readonly Seen[];
  readonly expected: (stated: Stated) => unknown;
}

export interface Compared {
  readonly matched: number;
  /** The operations that differ, and those that only one of the two has. */
  readonly differing: readonly string[];
}

/** Compares every operation of a document with those of an output. */
export function compared(stated: readonly Stated[], { seen, expected }: Output): Compared {
  const found = mapOf(seen.map(({ name, facts }) => [name, facts]));
  const names = new Set(stated.map(({ name }) => name));
  const differing = stated.filter(
    (one) => !found.has(one.name) || !isDeepStrictEqual(found.get(one.name), expected(one)),
  );
  return {
    matched: stated.length - differing.length,
    differing: [
      ...differing.map(({ name }) => name),
      ...[...found.keys()].filter((name) => !names.has(name)),
    ],
  };
}

/** A map of these, or an error where two have one key and one would be lost. */
function mapOf<T>(entries: readonly (readonly [string, T])[]): ReadonlyMap<string, T> {
  const map = new Map(entries);
  if (map.size < entries.length) {
    throw new Error('two things have one name', { cause: entries.map(([key]) => key) });
  }
  return map;
}

function mapped<T, U>(
  map: ReadonlyMap<string, T>,
  change: (value: T) => U,
): ReadonlyMap<string, U> {
  return new Map([...map].map(([key, value]) => [key, change(value)]));
}

/** What an operation is called here where its source gives it no name. */
function unnamed(method: string, path: string): string {
  return `${method} ${path}`;
}

//#region the walk of the raw JSON

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

/** The style of a parameter whose source states none, by where it is. */
const STYLES: ReadonlyMap<string, string> = new Map([
  ['path', 'simple'],
  ['header', 'simple'],
  ['query', 'form'],
  ['cookie', 'form'],
]);

function entriesOf(value: unknown): readonly (readonly [string, unknown])[] {
  if (value === undefined) {
    return [];
  }
  if (!isJsonObject(value)) {
    throw new TypeError('not an object', { cause: value });
  }
  return membersOf(value);
}

function at(value: unknown, key: string): unknown {
  return new Map(entriesOf(value)).get(key);
}

/** A part of the document, which is refused where it is a reference: none is followed here. */
function partOf(value: unknown): unknown {
  if (at(value, '$ref') !== undefined) {
    throw new Error('a part is a reference', { cause: value });
  }
  return value;
}

function itemsOf(value: unknown): readonly unknown[] {
  if (value !== undefined && !Array.isArray(value)) {
    throw new TypeError('not a list', { cause: value });
  }
  return value ?? [];
}

function textAt(value: unknown, key: string): string {
  const text = at(value, key);
  if (typeof text !== 'string') {
    throw new TypeError(`no text at ${key}`, { cause: value });
  }
  return text;
}

function truthAt(value: unknown, key: string, unsaid: boolean): boolean {
  const truth = at(value, key) ?? unsaid;
  if (typeof truth !== 'boolean') {
    throw new TypeError(`neither true nor false at ${key}`, { cause: value });
  }
  return truth;
}

function carriedBy(part: unknown, usual: string | undefined): Carried {
  const style = at(part, 'style') ?? usual;
  if (typeof style !== 'string') {
    throw new TypeError('a value has no style', { cause: part });
  }
  return {
    required: truthAt(part, 'required', false),
    style,
    explode: truthAt(part, 'explode', style === 'form'),
    reserved: truthAt(part, 'allowReserved', false),
  };
}

/** An operation's own parameters, and those of its path that it does not replace. */
function parametersOf(own: unknown, shared: unknown): Stated['parameters'] {
  const read = (list: unknown) =>
    itemsOf(list).map((item) => {
      const part = partOf(item);
      const place = textAt(part, 'in');
      return { place, name: textAt(part, 'name'), carried: carriedBy(part, STYLES.get(place)) };
    });
  const mine = read(own);
  const all = [
    ...mine,
    ...read(shared).filter(
      (one) => !mine.some(({ place, name }) => place === one.place && name === one.name),
    ),
  ];
  return new Map(
    all.map(({ place }) => [
      place,
      mapOf(all.filter((one) => one.place === place).map(({ name, carried }) => [name, carried])),
    ]),
  );
}

function contentOf(part: unknown, named: ReadonlyMap<unknown, string>): Content {
  return new Map(
    entriesOf(at(part, 'content')).map(([type, media]) => [
      type,
      named.get(at(at(media, 'schema'), '$ref')),
    ]),
  );
}

function bodyOf(body: unknown, named: ReadonlyMap<unknown, string>): Stated['body'] {
  return body === undefined
    ? undefined
    : { required: truthAt(partOf(body), 'required', false), content: contentOf(body, named) };
}

function answerOf(response: unknown, named: ReadonlyMap<unknown, string>): Answer {
  const headers = entriesOf(at(partOf(response), 'headers'));
  return {
    content: contentOf(response, named),
    headers: new Map(headers.map(([name, header]) => [name, carriedBy(partOf(header), 'simple')])),
  };
}

/** Every operation a parsed document states, in its order. */
export function walk(document: unknown): readonly Stated[] {
  const schemas = entriesOf(at(at(document, 'components'), 'schemas'));
  const named = new Map<unknown, string>(
    schemas.map(([name]) => [`#/components/schemas/${name}`, name]),
  );
  const stated = (path: string, item: unknown, method: string, operation: unknown): Stated => ({
    path,
    method,
    name:
      at(operation, 'operationId') === undefined
        ? unnamed(method, path)
        : textAt(operation, 'operationId'),
    parameters: parametersOf(at(operation, 'parameters'), at(item, 'parameters')),
    body: bodyOf(at(operation, 'requestBody'), named),
    statesResponses: at(operation, 'responses') !== undefined,
    statuses: new Map(
      entriesOf(at(operation, 'responses')).map(([key, one]) => [key, answerOf(one, named)]),
    ),
    security: itemsOf(at(operation, 'security') ?? at(document, 'security')).map(
      (requirement) => new Map(entriesOf(requirement)),
    ),
  });
  return entriesOf(at(document, 'paths')).flatMap(([path, item]) =>
    entriesOf(partOf(item))
      .filter(([method]) => METHODS.includes(method))
      .map(([method, operation]) => stated(path, item, method, operation)),
  );
}

//#endregion
//#region the definitions of endpoints

/** What the definitions of endpoints say, and the variables their paths are made of. */
export function inEndpoints(endpoints: readonly Endpoint[]): Output {
  return {
    seen: endpoints.map((one) => ({
      name: one.name ?? unnamed(one.method, one.path),
      facts: factsOf(one),
    })),
    expected: ({ path, method, parameters, body, statesResponses, statuses, security }) => ({
      path,
      method,
      parameters,
      security,
      variables: new Set(parameters.get('path')?.keys()),
      body: body && { required: body.required, content: new Set(body.content.keys()) },
      statesResponses,
      statuses: mapped(statuses, ({ content, headers }) => ({
        content: new Set(content.keys()),
        headers,
      })),
    }),
  };
}

function carriedOf({ required, style, explode, reserved }: Carried): Carried {
  return { required, style, explode, reserved };
}

function factsOf({
  path,
  parts,
  method,
  parameters,
  body,
  responses,
  security,
}: Endpoint): unknown {
  return {
    path,
    method,
    variables: new Set(parts.flatMap((one) => (one.part === 'variable' ? [one.name] : []))),
    parameters: new Map(
      parameters.map((one) => [
        one.in,
        mapOf(
          parameters
            .filter((other) => other.in === one.in)
            .map((other) => [other.name, carriedOf(other)]),
        ),
      ]),
    ),
    body: body && { required: body.required, content: new Set(body.content) },
    statesResponses: responses !== undefined,
    statuses: mapOf(
      (responses ?? []).map(({ status, content, headers }) => [
        status,
        {
          content: new Set(content),
          headers: mapOf(headers.map((one) => [one.name, carriedOf(one)])),
        },
      ]),
    ),
    security: security.map((all) => mapOf(all.map(({ scheme, asks }) => [scheme, asks]))),
  };
}

//#endregion
//#region the Zod module

/**
 * The addresses of a loaded Zod module, with the named schema that stands at each. An
 * operation is one found by its path and method, and its name is the one that leads to the
 * same schemas in every registry.
 */
export function inZod(module: unknown): Output {
  const named = new Map(entriesOf(at(module, 'components')).map(([name, one]) => [one, name]));
  const contents = (registry: unknown): Content =>
    new Map(entriesOf(registry).map(([type, schema]) => [type, named.get(schemaIn(schema))]));
  const names = (registry: unknown) =>
    new Set(
      entriesOf(registry).map(([name, schema]) => {
        schemaIn(schema);
        return name;
      }),
    );
  const within = (registry: unknown, read: (value: unknown) => unknown) =>
    new Map(entriesOf(registry).map(([key, value]) => [key, read(value)]));
  const registries = [
    ['parameters', (one: unknown) => within(one, names)],
    ['body', contents],
    ['content', (one: unknown) => within(one, contents)],
    ['headers', (one: unknown) => within(one, names)],
  ] as const;
  const exported = {
    parameters: 'parameters',
    body: 'bodies',
    content: 'responses',
    headers: 'headers',
  };
  const heldAt = (path: string, method: string, key: string): unknown =>
    at(at(at(module, key), path), method);
  const keys = Object.values(exported);
  const places = new Map(
    keys
      .flatMap((key) => entriesOf(at(module, key)))
      .flatMap(([path, item]) =>
        entriesOf(item).map(([method]) => [unnamed(method, path), [path, method] as const]),
      ),
  );
  const operations = entriesOf(at(module, 'operations'));
  const placesOf = (operation: unknown) =>
    [...places.values()].filter(([path, method]) =>
      keys.every((key) => at(operation, key) === heldAt(path, method, key)),
    );
  const nameAt = ([path, method]: readonly [string, string]): string =>
    operations.find(([, one]) =>
      keys.every((key) => at(one, key) === heldAt(path, method, key)),
    )?.[0] ?? unnamed(method, path);
  return {
    seen: [
      ...[...places.values()].map((place) => ({
        name: nameAt(place),
        facts: new Map<string, unknown>([
          ['place', place],
          ...registries.map(([fact, read]): readonly [string, unknown] => {
            const registry = heldAt(...place, exported[fact]);
            return [fact, registry === undefined ? undefined : read(registry)];
          }),
        ]),
      })),
      // A name that leads to no place, or to copies of what is at one.
      ...operations
        .filter(([, one]) => placesOf(one).length !== 1)
        .map(([name]) => ({ name: `${name}, at no one place`, facts: undefined })),
    ],
    expected: ({ path, method, parameters, body, statuses }) =>
      new Map<string, unknown>([
        ['place', [path, method]],
        ['parameters', mapped(parameters, (here) => new Set(here.keys()))],
        ['body', body?.content ?? new Map()],
        ['content', mapped(statuses, ({ content }) => content)],
        ['headers', mapped(statuses, ({ headers }) => new Set(headers.keys()))],
      ]),
  };
}

function schemaIn(value: unknown): z.ZodType {
  if (!(value instanceof z.ZodType)) {
    throw new TypeError('no schema is at an address');
  }
  return value;
}

//#endregion
//#region the module of types

/** A property of a type, as the compiler understands it. */
interface Property {
  readonly name: string;
  readonly required: boolean;
  readonly type: Type;
}

class TypesReader {
  readonly #checker: TypeChecker;
  readonly #from: Node;
  readonly #schemas: ReadonlyMap<Type, string>;

  constructor(checker: TypeChecker, from: Node, schemas: Type) {
    this.#checker = checker;
    this.#from = from;
    this.#schemas = new Map(this.members(schemas).map(({ name, type }) => [type, name]));
  }

  /** The properties that may hold a value. One of type `never` stands for nothing. */
  members(type: Type): readonly Property[] {
    return this.#checker.getPropertiesOfType(type).flatMap((symbol) => {
      const held = this.#checker.getNonNullableType(
        this.#checker.getTypeOfSymbolAtLocation(symbol, this.#from),
      );
      const required = (symbol.flags & SymbolFlags.Optional) === 0;
      return (held.flags & TypeFlags.Never) === 0
        ? [{ name: symbol.name, required, type: held }]
        : [];
    });
  }

  facts(operation: Type): object {
    const parts = new Map(this.members(operation).map((one) => [one.name, one]));
    const body = parts.get('requestBody');
    return {
      parameters: new Map(
        this.#under(parts, 'parameters').map(({ name, required, type }) => [
          name,
          { required, names: this.#required(type) },
        ]),
      ),
      body: body && { required: body.required, content: this.#content(body.type) },
      statuses: new Map(
        this.#under(parts, 'responses').map(({ name, type }) => [
          name,
          {
            content: this.#content(type),
            headers: new Map(
              this.members(type)
                .filter((one) => one.name === 'headers')
                .flatMap((one) => [...this.#required(one.type)]),
            ),
          },
        ]),
      ),
    };
  }

  #under(parts: ReadonlyMap<string, Property>, name: string): readonly Property[] {
    const part = parts.get(name);
    return part === undefined ? [] : this.members(part.type);
  }

  #required(type: Type): ReadonlyMap<string, boolean> {
    return new Map(this.members(type).map(({ name, required }) => [name, required]));
  }

  #content(holder: Type): Content {
    return new Map(
      this.members(holder)
        .filter(({ name }) => name === 'content')
        .flatMap(({ type }) => this.members(type))
        .map(({ name, type }) => [name, this.#schemas.get(type)]),
    );
  }
}

/** What the module of types in a file says, asked of the compiler and not of its text. */
export function inTypes(file: string): Output {
  const program = createProgram([file], {
    strict: true,
    exactOptionalPropertyTypes: true,
    noEmit: true,
    target: ScriptTarget.ESNext,
    lib: ['lib.esnext.d.ts'],
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    types: [],
  });
  const objections = getPreEmitDiagnostics(program).map(({ messageText }) =>
    flattenDiagnosticMessageText(messageText, ' '),
  );
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(file);
  const module = source && checker.getSymbolAtLocation(source);
  if (objections.length > 0 || source === undefined || module === undefined) {
    throw new Error('the module of types does not compile', { cause: objections });
  }
  const exported = new Map(
    checker
      .getExportsOfModule(module)
      .map((symbol) => [symbol.name, checker.getDeclaredTypeOfSymbol(symbol)]),
  );
  const typeOf = (name: string): Type => {
    const type = exported.get(name);
    if (type === undefined) {
      throw new Error(`the module does not export ${name}`);
    }
    return type;
  };
  const schemas = checker.getPropertyOfType(typeOf('components'), 'schemas');
  if (schemas === undefined) {
    throw new Error('the module has no named schemas');
  }
  const reader = new TypesReader(
    checker,
    source,
    checker.getTypeOfSymbolAtLocation(schemas, source),
  );
  const operations = new Map(
    reader.members(typeOf('operations')).map(({ name, type }) => [type, name]),
  );
  const atPaths = reader.members(typeOf('paths')).flatMap(({ name: path, type: item }) =>
    reader
      .members(item)
      .filter(({ name }) => name !== 'parameters')
      .map(({ name: method, type }) => ({ path, method, type })),
  );
  return {
    seen: [
      ...atPaths.map(({ path, method, type }) => ({
        name: operations.get(type) ?? unnamed(method, path),
        facts: { path, method, ...reader.facts(type) },
      })),
      // One at no path can be called by nobody, and the walk has none.
      ...[...operations]
        .filter(([type]) => !atPaths.some((one) => one.type === type))
        .map(([, name]) => ({ name, facts: undefined })),
    ],
    expected: ({ path, method, parameters, body, statuses }) => ({
      path,
      method,
      parameters: mapped(parameters, (here) => ({
        required: [...here.values()].some(({ required }) => required),
        names: mapped(here, ({ required }) => required),
      })),
      body,
      statuses: mapped(statuses, ({ content, headers }) => ({
        content,
        headers: mapped(headers, ({ required }) => required),
      })),
    }),
  };
}

//#endregion
