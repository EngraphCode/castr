/**
 * Finds what does not hold together in where the things a document defines are, in what they are
 * called, and in which documents they are of. What each of them is, it does not ask.
 *
 * `root.ts` gives it a whole document, of which it reads no more than `Described`.
 */

import { isDeepStrictEqual } from 'node:util';

import type { DefinedKind, DefinitionFault } from './definition-fault.js';
import type { DefinitionId, Edge, Resource, ResourceId } from './model.js';
import { namesOfTwo } from './names.js';
import { positionsOf } from './positions.js';
import type { Alias } from './types/alias.js';
import type { Boundaries } from './types/boundaries.js';
import type { Documents } from './types/documents.js';
import type { Reusable } from './types/part.js';
import type { Words } from './types/words.js';

/** What is defined at one place: a thing, or a use of one. */
interface Filing {
  readonly id: DefinitionId;
  readonly aliases: readonly Alias[];
  readonly uses?: { readonly edge: Edge; readonly instead?: Words };
}

/** A document, as far as where its definitions are and what they are called. */
interface Described {
  readonly definitions: Readonly<Record<DefinedKind, readonly Filing[]>>;
  readonly resources: readonly Resource[];
  readonly documents?: Documents;
  readonly record: Boundaries['record'];
}

export function distinct<T>(list: readonly T[]): readonly T[] {
  return list.filter(
    (one, index) => list.findIndex((other) => isDeepStrictEqual(one, other)) === index,
  );
}

/** Every kind. One that is missing here does not compile. */
export const KINDS: { readonly [K in DefinedKind]: K } = {
  shape: 'shape',
  'path-item': 'path-item',
  operation: 'operation',
  parameter: 'parameter',
  header: 'header',
  body: 'body',
  media: 'media',
  response: 'response',
  example: 'example',
  follow: 'follow',
  callback: 'callback',
  scheme: 'scheme',
  tag: 'tag',
};

/** Each kind and identity that more than one definition has, said once. */
function definedTwice({ definitions }: Described): readonly DefinitionFault[] {
  return Object.values(KINDS).flatMap((kind) => {
    const held = definitions[kind];
    return held
      .filter(({ id }, position) => positionsOf(held, id)[1] === position)
      .map(({ id }) => ({ fault: 'defined twice' as const, kind, id }));
  });
}

function namedTwice({ definitions, resources }: Described): readonly DefinitionFault[] {
  return Object.values(KINDS).flatMap((kind) =>
    resources.flatMap(({ id }) =>
      [...namesOfTwo(definitions[kind], id)].map((name) => ({
        fault: 'one name for two' as const,
        kind,
        name,
        in: id,
      })),
    ),
  );
}

/** The kinds of which a use can be filed. One that is missing here does not compile. */
const REUSABLE: { readonly [K in Reusable]: K } = {
  parameter: 'parameter',
  header: 'header',
  body: 'body',
  response: 'response',
  example: 'example',
  follow: 'follow',
  scheme: 'scheme',
};

function heldAt(
  { definitions }: Described,
  kind: DefinedKind,
  id: DefinitionId,
): Filing | undefined {
  const [first] = positionsOf(definitions[kind], id);
  return first === undefined ? undefined : definitions[kind][first];
}

/** The use a use leads to, where what is filed there is one. */
function usedBy(described: Described, kind: Reusable, { uses }: Filing): Filing | undefined {
  const target = uses?.edge.target;
  const found = target?.state === 'resolved' ? heldAt(described, kind, target.to) : undefined;
  return found?.uses === undefined ? undefined : found;
}

function usesOfNothing(described: Described): readonly DefinitionFault[] {
  return Object.values(REUSABLE).flatMap((kind) => {
    const filed = described.definitions[kind].filter(({ uses }) => uses !== undefined);
    return [
      ...filed
        .filter(({ uses }) => uses?.edge.target.state === 'resolved' && !says(uses.instead))
        .map(({ id }) => ({ fault: 'only another name' as const, kind, id })),
      ...filed
        .filter((one) => comesBack(one, (from) => usedBy(described, kind, from)))
        .map(({ id }) => ({ fault: 'use of itself' as const, kind, id })),
    ];
  });
}

function says(words: Words | undefined): boolean {
  return Object.values(words ?? {}).some((word) => word !== undefined);
}

function anchorsOfNothing(described: Described): readonly DefinitionFault[] {
  return described.resources.flatMap(({ id, dynamicAnchors }) =>
    [...dynamicAnchors].flatMap(([anchor, to]) =>
      heldAt(described, 'shape', to) === undefined
        ? [{ fault: 'anchor of nothing' as const, resource: id, anchor, to }]
        : [],
    ),
  );
}

/** Every document that is spoken of, the entry first. */
function documentsOf({ documents }: Described): readonly ResourceId[] {
  if (documents === undefined) {
    return [];
  }
  const others = documents.made === 'of several' ? documents.others : [];
  return [documents.entry, ...others].map(({ is }) => is);
}

function documentsTwice(described: Described): readonly DefinitionFault[] {
  const all = documentsOf(described);
  const again = all.filter(
    (one, index) => all.findIndex((other) => isDeepStrictEqual(one, other)) < index,
  );
  return distinct(again).map((resource) => ({ fault: 'one document twice', resource }));
}

/** The documents the record says a version of. */
function versionedIn({ record }: Described): readonly ResourceId[] {
  return (record.versions ?? []).map(({ of }) => of);
}

function versionsTwice(described: Described): readonly DefinitionFault[] {
  const all = versionedIn(described);
  const again = all.filter(
    (one, index) => all.findIndex((other) => isDeepStrictEqual(one, other)) < index,
  );
  return distinct(again).map((resource) => ({ fault: 'two versions', resource }));
}

function filedIn(aliases: readonly Alias[]): readonly ResourceId[] {
  return aliases.flatMap((one) => (one.kind === 'component' ? [one.in] : []));
}

function resourcesNotHeld(described: Described): readonly DefinitionFault[] {
  const used = distinct([
    ...Object.values(KINDS).flatMap((kind) => {
      return described.definitions[kind].flatMap(({ id, aliases }) => [
        id.resource,
        ...filedIn(aliases),
      ]);
    }),
    ...documentsOf(described),
    ...versionedIn(described),
  ]);
  return used
    .filter((resource) => !described.resources.some(({ id }) => isDeepStrictEqual(id, resource)))
    .map((resource) => ({ fault: 'resource not held', resource }));
}

/** Whether going from one thing to the next, and on, comes to the first again. */
export function comesBack<T>(first: T, after: (one: T) => T | undefined): boolean {
  const met = new Set<T>();
  let next = after(first);
  while (next !== undefined && !met.has(next)) {
    met.add(next);
    next = after(next);
  }
  return met.has(first);
}

/** Every fault of the places, the names and the documents of what is defined. */
export function definitionFaultsIn(described: Described): readonly DefinitionFault[] {
  return [
    ...definedTwice(described),
    ...namedTwice(described),
    ...usesOfNothing(described),
    ...anchorsOfNothing(described),
    ...resourcesNotHeld(described),
    ...documentsTwice(described),
    ...versionsTwice(described),
  ];
}
