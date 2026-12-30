/**
 * What a writer reads from the boundary half that no one part states by itself.
 *
 * A description says some things once for many places: a path's parameters for each of
 * its operations, an API's servers and security for every operation that names none. A
 * writer needs the answer at one boundary. These functions give it from the model alone,
 * with no fact about the format the model was read from.
 */

import { isDeepStrictEqual } from 'node:util';

import type {
  Boundaries,
  Operation,
  Parameter,
  Part,
  PathItem,
  Security,
  Server,
  Use,
} from './boundary.js';
import { inTheseWords } from './filed.js';
import type { DefinitionId, Edge, Method, ParameterLocation, TemplatePart } from './model.js';

/** One operation at one path: where a request and its responses cross. */
export interface Boundary {
  readonly path: readonly TemplatePart[];
  readonly method: Method;
  readonly item: DefinitionId;
  readonly operation: DefinitionId;
}

function targetOf({ target }: Edge): DefinitionId {
  if (target.state !== 'resolved') {
    throw new Error('a part is used through a reference with no one target');
  }
  return target.to;
}

function partInForce(model: Boundaries, id: DefinitionId): Part {
  const found = model.parts.find((one) => isDeepStrictEqual(one.id, id));
  if (found === undefined) {
    throw new Error(`no part at ${JSON.stringify(id)}`);
  }
  if (found.part.part !== 'used') {
    return found.part;
  }
  const { edge, instead } = found.part.use;
  const part = partInForce(model, targetOf(edge));
  return withWords(part, instead);
}

function withWords<P extends Part>(part: P, instead: Parameters<typeof inTheseWords>[1]): P {
  return { ...part, is: inTheseWords(part.is, instead) };
}

/** A field that an item and the one it takes in both give. Each method is a field of its own. */
type FieldTwice =
  | { readonly field: 'summary' | 'description' | 'servers' | 'parameters' }
  | { readonly field: 'method'; readonly method: Method }
  | { readonly field: 'extension'; readonly name: string };

/** What an item is with the one it takes in, and the fields that both give. */
interface Taken {
  readonly item: PathItem;
  readonly twice: readonly FieldTwice[];
}

function ownItemAt(model: Boundaries, id: DefinitionId): PathItem {
  const part = partInForce(model, id);
  if (part.part !== 'path-item') {
    throw new Error(`a ${part.part} stands where what is said of a path was looked for`);
  }
  return part.is;
}

function takenAt(model: Boundaries, id: DefinitionId): Taken {
  const { from, ...own } = ownItemAt(model, id);
  return from === undefined
    ? { item: own, twice: [] }
    : takingIn(own, itemAt(model, targetOf(from)));
}

function itemAt(model: Boundaries, id: DefinitionId): PathItem {
  return takenAt(model, id).item;
}

function fieldsTwice(own: PathItem, other: PathItem): readonly FieldTwice[] {
  const words = (['summary', 'description', 'servers'] as const).filter(
    (field) => own[field] !== undefined && other[field] !== undefined,
  );
  const methods = own.operations.filter(({ method }) =>
    other.operations.some((one) => isDeepStrictEqual(one.method, method)),
  );
  const names = [...own.extensions.keys()].filter((name) => other.extensions.has(name));
  return [
    ...words.map((field) => ({ field })),
    ...(own.parameters.length > 0 && other.parameters.length > 0
      ? [{ field: 'parameters' } as const]
      : []),
    ...methods.map(({ method }) => ({ field: 'method', method }) as const),
    ...names.map((name) => ({ field: 'extension', name }) as const),
  ];
}

/**
 * An item with what it takes in from another. What a field means that both give, no format
 * defines: it is as the item itself gives it, and is named in `twice`.
 */
function takingIn(own: PathItem, other: PathItem): Taken {
  const others = other.operations.filter(
    ({ method }) => !own.operations.some((one) => isDeepStrictEqual(one.method, method)),
  );
  const item = {
    ...other,
    ...own,
    parameters: own.parameters.length > 0 ? own.parameters : other.parameters,
    operations: [...others, ...own.operations],
    extensions: new Map([...other.extensions, ...own.extensions]),
  };
  return { item, twice: fieldsTwice(own, other) };
}

/**
 * Each field that a path's item and the one it takes in both give, with the item that takes the
 * other in. OpenAPI leaves what such a field means undefined (Path Item Object, `$ref`), so a
 * reader of these functions' answers asks here whether one of them rests on it.
 */
export function pathsSaidTwice(
  model: Boundaries,
): readonly { readonly of: DefinitionId; readonly twice: FieldTwice }[] {
  return model.parts
    .filter(({ part }) => part.part === 'path-item')
    .flatMap(({ id }) => takenAt(model, id).twice.map((twice) => ({ of: id, twice })));
}

function operationAt(model: Boundaries, id: DefinitionId): Operation {
  const part = partInForce(model, id);
  if (part.part !== 'operation') {
    throw new Error(`a ${part.part} stands where an operation was looked for`);
  }
  return part.is;
}

function parameterAt(model: Boundaries, id: DefinitionId): Parameter {
  const part = partInForce(model, id);
  if (part.part !== 'parameter') {
    throw new Error(`a ${part.part} stands where a parameter was looked for`);
  }
  return part.is;
}

/**
 * The boundaries of an API: one for each operation of each path's item. One item used at
 * two paths gives two boundaries with one operation; a path whose item has no operation
 * gives none.
 */
export function boundariesOf(model: Boundaries): readonly Boundary[] {
  return (model.api.paths ?? []).flatMap(({ path, item }) => {
    const at = targetOf(item.edge);
    return itemAt(model, at).operations.map(({ method, operation }) => ({
      path,
      method,
      item: at,
      operation: targetOf(operation.edge),
    }));
  });
}

/**
 * The parameters in force at a boundary: those of the path's item, each replaced by the
 * operation's parameter of the same name and location where there is one, then the rest
 * of the operation's.
 */
export function parametersInForce(model: Boundaries, boundary: Boundary): readonly Parameter[] {
  const read = (uses: readonly Use<'parameter'>[]): Parameter[] =>
    uses.map((use) => parameterAt(model, targetOf(use.edge)));
  const own = read(operationAt(model, boundary.operation).parameters);
  const same = (a: Parameter, b: Parameter): boolean =>
    a.name === b.name && a.location === b.location;
  const inherited = read(itemAt(model, boundary.item).parameters).filter(
    (one) => !own.some((other) => same(one, other)),
  );
  return [...inherited, ...own];
}

/**
 * The characters that never stand unescaped in the text of a parameter carried here. OpenAPI
 * 3.2.1, "Path Templating": the value of a parameter in a path "MUST NOT contain any unescaped
 * "generic syntax" characters described by RFC3986: forward slashes (`/`), question marks
 * (`?`), or hashes (`#`)". No description can say otherwise, so its location says it.
 */
export function neverUnescaped(location: ParameterLocation): readonly string[] {
  return location === 'path' ? ['/', '?', '#'] : [];
}

/** The security in force at a boundary: the operation's where it states any, else the API's. */
export function securityInForce(model: Boundaries, boundary: Boundary): Security {
  return operationAt(model, boundary.operation).security ?? model.api.security;
}

/** The servers in force at a boundary: the operation's, else its path's, else the API's. */
export function serversInForce(model: Boundaries, boundary: Boundary): readonly Server[] {
  return (
    operationAt(model, boundary.operation).servers ??
    itemAt(model, boundary.item).servers ??
    model.api.servers
  );
}
