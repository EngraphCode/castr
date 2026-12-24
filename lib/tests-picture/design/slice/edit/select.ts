/** Keeps some of a document's operations, or drops some, with what only those used. */

import { isDeepStrictEqual } from 'node:util';

import { positionsOf } from '../../positions.js';
import type { Dangling, Defined, Definitions, Filed, Kind, Root } from '../../root.js';
import { atLeastOne } from '../../shapes.js';
import { printTemplate } from '../grammar/path-template.js';
import { THE_DOCUMENT } from '../write/refusal.js';

import {
  edgesOfEntry,
  everyDefinition,
  isAddressed,
  operationsOf,
  placeOf,
  reachedFrom,
  sound,
  withEach,
} from './edited.js';
import type { AtPath } from './edited.js';
import { answering, refused, unless } from './refusal.js';
import type { Edited, OperationAddress, Reason, Tried } from './refusal.js';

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
    ...(entry.api.paths && {
      paths: entry.api.paths.filter(({ path }) => !emptied.has(printTemplate(path))),
    }),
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

function hasItsOwnName({ id }: Filed<Kind>): boolean {
  const [first] = id.place;
  return first?.step === 'named' || first?.step === 'part';
}

function anchorsOf(root: Root): readonly Dangling[] {
  return root.resources.flatMap(({ dynamicAnchors }) =>
    [...dynamicAnchors.values()].map((to) => ({ kind: 'shape' as const, to })),
  );
}

/** The definitions that stay: what is used, what never was, and what the caller keeps. */
function staying(before: Root, after: Root, unused: Selection['unused']): ReadonlySet<Filed<Kind>> {
  const used = reachedFrom(before, [...edgesOfEntry(before), ...anchorsOf(before)]);
  const places = [...used].map(({ id }) => id);
  const wasUsed = ({ id }: Filed<Kind>): boolean =>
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

function only(root: Root, stays: ReadonlySet<Filed<Kind>>): Root {
  const gone = everyDefinition(root).flatMap(({ one }) => (stays.has(one) ? [] : [one]));
  const left = <K extends Kind>(kind: K): readonly Filed<K>[] => {
    const held: readonly Filed<K>[] = root.definitions[kind];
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
  const { unsettled, ...record } = root.record;
  const isGone = (id: Defined<Kind>['id']): boolean => positionsOf(gone, id).length > 0;
  const open = atLeastOne((unsettled ?? []).filter(({ of }) => !isGone(of)));
  return {
    ...root,
    definitions,
    record: {
      ...record,
      written: record.written.filter((one) => !isGone(one.in) && !isGone(one.to)),
      places: record.places.filter((one) => !isGone(one.in)),
      closed: record.closed.filter((one) => !isGone(one.in)),
      unsaid: record.unsaid.filter(({ of }) => !isGone(of)),
      ...(open && { unsettled: open }),
    },
  };
}

/** The document with only the operations chosen. */
export function selectOperations(root: Root, selection: Selection): Edited<Root> {
  return answering({ edit: 'select operations' }, selected(root, selection));
}

function selected(root: Root, selection: Selection): Tried<Root> {
  const all = operationsOf(root);
  const [unknown, ...others] = selection.operations
    .filter((address) => !all.some((one) => isAddressed(one, address)))
    .map((operation): Reason => ({
      kind: 'UNKNOWN-OPERATION',
      at: THE_DOCUMENT,
      why: { operation },
    }));
  if (unknown !== undefined) {
    return refused(unknown, ...others);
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
    const of = 'dropping an operation of a path item that stands at two paths';
    return refused({ kind: 'NOT-YET-BUILT', at: placeOf(shared.item), why: { of } });
  }
  const after = without(root, dropped);
  const result = only(after, staying(root, after, selection.unused));
  const left = new Set(operationsOf(result).map(({ operation }) => operation));
  const linked = [...dropped]
    .filter(
      ({ operation }) => result.definitions.operation.includes(operation) && !left.has(operation),
    )
    .map(({ operation }): Reason => ({ kind: 'STILL-LED-TO', at: placeOf(operation), why: {} }));
  const unlinked = unless(linked, result);
  return unlinked.ok ? sound(unlinked.value) : unlinked;
}
