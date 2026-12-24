/**
 * Finds what a list holds by where it is, without comparing it with each of the others: a
 * document may define thousands of things, each referring to the next.
 *
 * An identity is a value and not a key, so things are kept under the single values it is
 * made of, one within another, and only those few that share them all are compared.
 */

import { isDeepStrictEqual } from 'node:util';

import type { DefinitionId } from './model.js';

interface Identified {
  readonly id: DefinitionId;
}

/** What is kept under the values so far: the positions in the list, and what is further in. */
interface Kept {
  readonly positions: number[];
  readonly within: Map<unknown, Kept>;
}

const KEPT = new WeakMap<readonly Identified[], Kept>();

function nothing(): Kept {
  return { positions: [], within: new Map() };
}

/**
 * The single values something is made of, in an order that does not hang on how it was
 * made. What a map holds is left out, for its order says nothing: comparing tells it apart.
 */
function valuesIn(value: unknown): readonly unknown[] {
  if (typeof value !== 'object' || value === null) {
    return [value];
  }
  if (value instanceof Map) {
    return [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((member) => valuesIn(member));
  }
  return Object.entries(value)
    .sort(([one], [other]) => (one < other ? -1 : 1))
    .flatMap(([, member]) => valuesIn(member));
}

function keptOf(list: readonly Identified[]): Kept {
  const known = KEPT.get(list);
  if (known !== undefined) {
    return known;
  }
  const kept = nothing();
  for (const [position, { id }] of list.entries()) {
    let at = kept;
    for (const value of valuesIn(id)) {
      const next = at.within.get(value) ?? nothing();
      at.within.set(value, next);
      at = next;
    }
    at.positions.push(position);
  }
  KEPT.set(list, kept);
  return kept;
}

/** The positions in a list of every thing at one place, in order. The list never changes. */
export function positionsOf(list: readonly Identified[], id: DefinitionId): readonly number[] {
  let at: Kept | undefined = keptOf(list);
  for (const value of valuesIn(id)) {
    at = at?.within.get(value);
  }
  return (at?.positions ?? []).filter((position) => isDeepStrictEqual(list[position]?.id, id));
}
