/** Keeps some of a document's operations, or drops some, with what only those used. */

import { isDeepStrictEqual } from 'node:util';

import type { Dangling, Defined, Definitions, Kind, Root } from '../../root.js';

import {
  edgesOfEntry,
  everyDefinition,
  isAddressed,
  operationsOf,
  placeOf,
  reachedFrom,
  refused,
  sound,
  withEach,
} from './edited.js';
import type { AtPath, Edited, OperationAddress } from './edited.js';

interface Selection {
  readonly which: 'keep' | 'drop';
  readonly operations: readonly OperationAddress[];
  /**
   * What becomes of a schema, or another thing with a name of its own, that only dropped
   * operations used. One that nothing used before is never dropped. What stands in an
   * operation, as its responses do, goes with it.
   */
  readonly unused: 'drop' | 'keep';
}

/** The document without these operations, and without each path that loses its last one. */
function without(root: Root, dropped: ReadonlySet<AtPath>): Root {
  if (root.entry.entry !== 'api') {
    return root;
  }
  const { entry } = root;
  const emptied = new Set<string>();
  for (const { path, item } of dropped) {
    const others = item.is.operations.filter(({ method }) => !isDropped(dropped, item, method));
    if (others.length === 0) {
      emptied.add(path);
    }
  }
  const api = {
    ...entry.api,
    paths: entry.api.paths.filter(({ template }) => !emptied.has(template)),
  };
  return withEach({ ...root, entry: { ...entry, api } }, 'path-item', (item) => ({
    ...item,
    is: {
      ...item.is,
      operations: item.is.operations.filter(({ method }) => !isDropped(dropped, item, method)),
    },
  }));
}

function isDropped(
  dropped: ReadonlySet<AtPath>,
  item: Defined<'path-item'>,
  method: AtPath['method'],
): boolean {
  return [...dropped].some((one) => one.item === item && isDeepStrictEqual(one.method, method));
}

function hasItsOwnName({ id }: Defined<Kind>): boolean {
  const [first] = id.place;
  return first?.step === 'named' || first?.step === 'part';
}

function anchorsOf(root: Root): readonly Dangling[] {
  return root.resources.flatMap(({ dynamicAnchors }) =>
    [...dynamicAnchors.values()].map((to) => ({ kind: 'shape' as const, to })),
  );
}

/** The definitions that stay: what is used, what never was, and what the caller keeps. */
function staying(
  before: Root,
  after: Root,
  unused: Selection['unused'],
): ReadonlySet<Defined<Kind>> {
  const used = reachedFrom(before, [...edgesOfEntry(before), ...anchorsOf(before)]);
  const places = [...used].map(({ id }) => id);
  const wasUsed = ({ id }: Defined<Kind>): boolean =>
    places.some((place) => isDeepStrictEqual(place, id));
  const kept = everyDefinition(after).filter(
    ({ kind, one }) =>
      !wasUsed(one) ||
      (unused === 'keep' && kind !== 'operation' && kind !== 'path-item' && hasItsOwnName(one)),
  );
  return reachedFrom(after, [
    ...edgesOfEntry(after),
    ...anchorsOf(after),
    ...kept.map(({ kind, one }) => ({ kind, to: one.id })),
  ]);
}

function only(root: Root, stays: ReadonlySet<Defined<Kind>>): Root {
  const gone = everyDefinition(root).flatMap(({ one }) => (stays.has(one) ? [] : [one.id]));
  const left = <K extends Kind>(kind: K): readonly Defined<K>[] => {
    const held: readonly Defined<K>[] = root.definitions[kind];
    return held.filter((one) => stays.has(one));
  };
  const definitions: Definitions = {
    shape: left('shape'),
    'path-item': left('path-item'),
    operation: left('operation'),
    parameter: left('parameter'),
    header: left('header'),
    body: left('body'),
    media: left('media'),
    response: left('response'),
    example: left('example'),
    follow: left('follow'),
    callback: left('callback'),
    scheme: left('scheme'),
    tag: left('tag'),
  };
  const isGone = (id: Defined<Kind>['id']): boolean =>
    gone.some((one) => isDeepStrictEqual(one, id));
  return {
    ...root,
    definitions,
    record: {
      ...root.record,
      written: root.record.written.filter((one) => !isGone(one.in) && !isGone(one.to)),
      unsaid: root.record.unsaid.filter(({ of }) => !isGone(of)),
    },
  };
}

/** The document with only the operations chosen. */
export function selectOperations(root: Root, selection: Selection): Edited<Root> {
  const all = operationsOf(root);
  const unknown = selection.operations.find(
    (address) => !all.some((one) => isAddressed(one, address)),
  );
  if (unknown !== undefined) {
    const why = 'the document has no such operation';
    return refused('UNKNOWN-OPERATION', why, { operation: unknown });
  }
  const dropped = new Set(
    all.filter(
      (one) =>
        selection.operations.some((address) => isAddressed(one, address)) ===
        (selection.which === 'drop'),
    ),
  );
  const shared = [...dropped].find((one) =>
    all.some((other) => other.item === one.item && other.path !== one.path),
  );
  if (shared !== undefined) {
    const why = 'dropping an operation of a path item that stands at two paths';
    return refused('NOT-YET-BUILT', why, { at: placeOf(shared.item) });
  }
  const after = without(root, dropped);
  const result = only(after, staying(root, after, selection.unused));
  const left = new Set(operationsOf(result).map(({ operation }) => operation));
  const linked = [...dropped].find(
    ({ operation }) => result.definitions.operation.includes(operation) && !left.has(operation),
  );
  if (linked !== undefined) {
    const why = 'a link or a name still leads to an operation dropped';
    return refused('DOES-NOT-HOLD-TOGETHER', why, { at: placeOf(linked.operation) });
  }
  return sound(result);
}
