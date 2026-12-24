/**
 * One order for any values of the model, so that a list whose order means nothing can be put
 * in it. The order itself says nothing: it is only the same however the list was written.
 */

import type { AtLeastOne } from './model.js';

const RANKS = ['undefined', 'boolean', 'number', 'bigint', 'string', 'object'];

/** The members of a value that holds others, in an order that its making has no part in. */
function membersOf(value: object): readonly unknown[] {
  if (Array.isArray(value)) {
    return value;
  }
  if (value instanceof Set) {
    return [...value].sort(compare);
  }
  const entries = value instanceof Map ? [...value] : Object.entries(value);
  return entries.sort(compare);
}

function compareLists(one: readonly unknown[], other: readonly unknown[]): number {
  for (const [index, member] of one.entries()) {
    if (index >= other.length) {
      return 1;
    }
    const apart = compare(member, other[index]);
    if (apart !== 0) {
      return apart;
    }
  }
  return one.length - other.length;
}

/** Below 0, 0 or above it, as `sort` takes it. Two values are 0 only where they are equal. */
function compare(one: unknown, other: unknown): number {
  if (typeof one === 'object' && typeof other === 'object' && one !== null && other !== null) {
    return compareLists(membersOf(one), membersOf(other));
  }
  if (typeof one !== typeof other) {
    return RANKS.indexOf(typeof one) - RANKS.indexOf(typeof other);
  }
  if (Object.is(one, other)) {
    return 0;
  }
  return isBefore(one, other) ? -1 : 1;
}

function isBefore(one: unknown, other: unknown): boolean {
  if (typeof one === 'string' && typeof other === 'string') {
    return one < other;
  }
  if (typeof one === 'bigint' && typeof other === 'bigint') {
    return one < other;
  }
  return Number(one) < Number(other);
}

/** The same values in the one order. Equal ones all stay: a choice of exactly one counts them. */
export function inOneOrder<Member>(list: AtLeastOne<Member>): AtLeastOne<Member>;
export function inOneOrder<Member>(list: readonly Member[]): readonly Member[];
export function inOneOrder(list: readonly unknown[]): readonly unknown[] {
  return [...list].sort(compare);
}
