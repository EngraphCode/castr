/**
 * What every edit of a document shares: how an operation is found, and what uses what.
 *
 * An edit is given a whole document and gives a new one. The one it was given is unchanged.
 */

import { isDeepStrictEqual } from 'node:util';

import type { DefinitionId, Method } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';
import { resolvedIn } from '../../shapes.js';
import { danglingEdges, definitionAt, faultsIn, isPart } from '../../root.js';
import type {
  Dangling,
  Defined,
  Definitions,
  EdgeTo,
  Filed,
  Kind,
  Reused,
  Root,
  UseOf,
} from '../../root.js';
import { printTemplate } from '../grammar/path-template.js';
import { THE_DOCUMENT } from '../write/refusal.js';
import type { ModelPlace } from '../write/refusal.js';

import { refused, unless } from './refusal.js';
import type { OperationAddress, Tried } from './refusal.js';

/** One operation at one path. */
export interface AtPath {
  readonly path: string;
  readonly item: Defined<'path-item'>;
  readonly method: Method;
  readonly operation: Defined<'operation'>;
}

/** The definition a use points at. */
export function targetOf<K extends Kind>(root: Root, use: UseOf<K>): Defined<K> | undefined {
  // Words given at a use, in place of the part's own, lead nowhere.
  const { edge, instead: _instead, ...unused } = use;
  const { kind, target, ...left }: EdgeTo<K> = edge;
  nothingElse(unused);
  nothingElse(left);
  const to = resolvedIn(target);
  return to && partFrom(root, kind, to);
}

/** The part at a place, or the one that a use filed there is of, by way of any others. */
function partFrom<K extends Kind>(root: Root, kind: K, id: DefinitionId): Defined<K> | undefined {
  const met = new Set<object>();
  let found: Defined<K> | Reused<K> | undefined = definitionAt(root, kind, id);
  while (found !== undefined && !isPart(found) && !met.has(found)) {
    met.add(found);
    const { uses, id: _id, aliases: _aliases, ...left } = found;
    nothingElse(left);
    const to = resolvedIn(uses.edge.target);
    found = to && definitionAt(root, kind, to);
  }
  return found !== undefined && isPart(found) ? found : undefined;
}

export function operationsOf(root: Root): readonly AtPath[] {
  const paths = root.entry.entry === 'api' ? root.entry.api.paths : undefined;
  return (paths ?? []).flatMap(({ path, item: use }) => {
    const item = targetOf(root, use);
    return (item?.is.operations ?? []).flatMap(({ method, operation: used }) => {
      const operation = targetOf(root, used);
      return item === undefined || operation === undefined
        ? []
        : [{ path: printTemplate(path), item, method, operation }];
    });
  });
}

export function isAddressed(at: AtPath, address: OperationAddress): boolean {
  return address.by === 'name'
    ? at.operation.is.name === address.name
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
): readonly { readonly kind: Kind; readonly one: Filed<Kind> }[] {
  return KINDS.flatMap((kind) => {
    const held: readonly Filed<Kind>[] = root.definitions[kind];
    return held.map((one) => ({ kind, one }));
  });
}

/** Every edge of the API itself: in a document that holds nothing, each of them dangles. */
export function edgesOfEntry(root: Root): readonly Dangling[] {
  return danglingEdges({ ...root, definitions: NO_DEFINITIONS });
}

/** Every edge of one definition to another, found as those of the API are. */
export function edgesOf<K extends Kind>(
  root: Root,
  kind: K,
  definition: Filed<K>,
): readonly Dangling[] {
  const alone: Definitions = { ...NO_DEFINITIONS, [kind]: [definition] };
  const entry: Root['entry'] = { entry: 'shape', at: definition.id };
  // What its documents say is of the whole, and no edge of this one.
  const { documents: _documents, ...rest } = root;
  return danglingEdges({ ...rest, entry, definitions: alone }).filter(
    (one) => !(one.kind === 'shape' && isDeepStrictEqual(one.to, definition.id)),
  );
}

/** Every definition these edges lead to, and those that those lead to, and so on. */
export function reachedFrom(root: Root, edges: readonly Dangling[]): ReadonlySet<Filed<Kind>> {
  const reached = new Set<Filed<Kind>>();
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
export function editable(root: Root, address: OperationAddress): Tried<Defined<'operation'>> {
  const all = operationsOf(root);
  const [found, ...others] = all.filter((one) => isAddressed(one, address));
  if (found === undefined) {
    return refused({
      kind: 'UNKNOWN-OPERATION',
      at: THE_DOCUMENT,
      why: { operation: address },
    });
  }
  const uses = all.filter(({ operation }) => operation === found.operation);
  if (others.length > 0 || uses.length > 1) {
    const of = 'an operation at several addresses';
    return refused({ kind: 'NOT-YET-BUILT', at: placeOf(found.operation), why: { of } });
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
  change: (definition: Filed<K>) => Filed<K>,
): Root {
  const held: readonly Filed<K>[] = root.definitions[kind];
  return { ...root, definitions: { ...root.definitions, [kind]: held.map(change) } };
}

/** The document an edit made, if it holds together, or every fault it has. */
export function sound(root: Root): Tried<Root> {
  return unless(
    faultsIn(root).map((fault) => ({
      kind: 'DOES-NOT-HOLD-TOGETHER',
      at: THE_DOCUMENT,
      why: { fault },
    })),
    root,
  );
}
