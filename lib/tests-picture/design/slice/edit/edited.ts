/**
 * What every edit of a document shares: how an operation is addressed, how an edit is
 * refused, and what uses what.
 *
 * An edit is given a whole document and gives a new one. The one it was given is unchanged.
 */

import { isDeepStrictEqual } from 'node:util';

import type { DefinitionId, Method, Status } from '../../model.js';
import { danglingEdges, definitionAt, faultsIn } from '../../root.js';
import type { Dangling, Defined, Definitions, EdgeTo, Kind, Root, UseOf } from '../../root.js';
import type { Result } from '../read/source.js';
import type { ModelPlace } from '../write/refusal.js';

/** An operation by the name its source gives it, or by its path's own text and its method. */
export type OperationAddress =
  | { readonly by: 'name'; readonly name: string }
  | { readonly by: 'address'; readonly path: string; readonly method: Method };

/** Why an edit was not made: the address it was asked at, and the place reached in the model. */
export interface EditRefusal {
  readonly kind:
    | 'UNKNOWN-OPERATION'
    | 'UNKNOWN-RESPONSE'
    | 'UNKNOWN-MEDIA-TYPE'
    /** What would be added is there already. */
    | 'CLASH'
    /** The response refers to a schema, and the caller said to change none that way. */
    | 'SHARED'
    /** The response holds no object to add to. */
    | 'NO-OBJECT'
    /** The document made would have an edge to nothing, or another fault. */
    | 'DOES-NOT-HOLD-TOGETHER'
    | 'NOT-YET-BUILT';
  readonly why: string;
  readonly operation?: OperationAddress;
  readonly on?: Status;
  readonly mediaType?: string;
  readonly at?: ModelPlace;
  /** The other operations that use what would be changed. */
  readonly sharedWith?: readonly DefinitionId[];
}

export type Edited<T> = Result<T, EditRefusal>;

export function refused(
  kind: EditRefusal['kind'],
  why: string,
  where: Omit<EditRefusal, 'kind' | 'why'>,
): { readonly ok: false; readonly error: EditRefusal } {
  return { ok: false, error: { kind, why, ...where } };
}

/** One operation at one path. */
export interface AtPath {
  readonly path: string;
  readonly item: Defined<'path-item'>;
  readonly method: Method;
  readonly operation: Defined<'operation'>;
}

/** The definition a use points at. */
export function targetOf<K extends Kind>(root: Root, { edge }: UseOf<K>): Defined<K> | undefined {
  const { kind, target }: EdgeTo<K> = edge;
  return target.state === 'resolved' ? definitionAt(root, kind, target.to) : undefined;
}

export function operationsOf(root: Root): readonly AtPath[] {
  const paths = root.entry.entry === 'api' ? root.entry.api.paths : [];
  return paths.flatMap(({ template, item: use }) => {
    const item = targetOf(root, use);
    return (item?.is.operations ?? []).flatMap(({ method, operation: used }) => {
      const operation = targetOf(root, used);
      return item === undefined || operation === undefined
        ? []
        : [{ path: template, item, method, operation }];
    });
  });
}

export function isAddressed(at: AtPath, address: OperationAddress): boolean {
  return address.by === 'name'
    ? at.operation.is.name === address.name || at.operation.aliases.includes(address.name)
    : at.path === address.path && isDeepStrictEqual(at.method, address.method);
}

const NO_DEFINITIONS: Definitions = {
  shape: [],
  'path-item': [],
  operation: [],
  parameter: [],
  header: [],
  body: [],
  media: [],
  response: [],
  example: [],
  follow: [],
  callback: [],
  scheme: [],
  tag: [],
};

const KINDS = [
  'shape',
  'path-item',
  'operation',
  'parameter',
  'header',
  'body',
  'media',
  'response',
  'example',
  'follow',
  'callback',
  'scheme',
  'tag',
] as const satisfies readonly Kind[];

/** Every definition of every kind, with the kind it is. */
export function everyDefinition(
  root: Root,
): readonly { readonly kind: Kind; readonly one: Defined<Kind> }[] {
  return KINDS.flatMap((kind) => root.definitions[kind].map((one) => ({ kind, one })));
}

/** Every edge of the API itself: in a document that holds nothing, each of them dangles. */
export function edgesOfEntry(root: Root): readonly Dangling[] {
  return danglingEdges({ ...root, definitions: NO_DEFINITIONS });
}

/** Every edge of one definition to another, found as those of the API are. */
export function edgesOf<K extends Kind>(
  root: Root,
  kind: K,
  definition: Defined<K>,
): readonly Dangling[] {
  const alone: Definitions = { ...NO_DEFINITIONS, [kind]: [definition] };
  const entry: Root['entry'] = { entry: 'shape', at: definition.id };
  return danglingEdges({ ...root, entry, definitions: alone }).filter(
    (one) => !(one.kind === 'shape' && isDeepStrictEqual(one.to, definition.id)),
  );
}

/** Every definition these edges lead to, and those that those lead to, and so on. */
export function reachedFrom(root: Root, edges: readonly Dangling[]): ReadonlySet<Defined<Kind>> {
  const reached = new Set<Defined<Kind>>();
  const waiting = [...edges];
  for (let edge = waiting.pop(); edge !== undefined; edge = waiting.pop()) {
    const found = definitionAt(root, edge.kind, edge.to);
    if (found !== undefined && !reached.has(found)) {
      reached.add(found);
      waiting.push(...edgesOf(root, edge.kind, found));
    }
  }
  return reached;
}

/**
 * The operation at an address, where it and its path are each used once. An edit of one
 * used twice would change an operation nobody named.
 */
export function editable(root: Root, address: OperationAddress): Edited<Defined<'operation'>> {
  const all = operationsOf(root);
  const [found, ...others] = all.filter((one) => isAddressed(one, address));
  if (found === undefined) {
    const why = 'the document has no such operation';
    return refused('UNKNOWN-OPERATION', why, { operation: address });
  }
  const uses = all.filter(({ operation }) => operation === found.operation);
  if (others.length > 0 || uses.length > 1) {
    const why = 'an operation at several addresses';
    return refused('NOT-YET-BUILT', why, { operation: address, at: placeOf(found.operation) });
  }
  return { ok: true, value: found.operation };
}

export function placeOf({ id }: { readonly id: DefinitionId }): ModelPlace {
  return { definition: id, steps: [] };
}

/** A document with each definition of one kind changed as this says. */
export function withEach<K extends Kind>(
  root: Root,
  kind: K,
  change: (definition: Defined<K>) => Defined<K>,
): Root {
  const held: readonly Defined<K>[] = root.definitions[kind];
  return { ...root, definitions: { ...root.definitions, [kind]: held.map(change) } };
}

/** The document an edit made, if it holds together. */
export function sound(root: Root, operation?: OperationAddress): Edited<Root> {
  const [fault] = faultsIn(root);
  return fault === undefined
    ? { ok: true, value: root }
    : refused('DOES-NOT-HOLD-TOGETHER', fault.fault, {
        ...(operation && { operation }),
        ...('to' in fault && { at: placeOf({ id: fault.to }) }),
        ...('id' in fault && { at: placeOf(fault) }),
      });
}
