/**
 * The JSON values that evaluation compares, joins and makes.
 *
 * A key is one of a value only where the value itself holds it: what every object inherits, as
 * `toString`, is no key of it, and `__proto__` is a key as any other is.
 */

import type { JsonValue } from '../refusals/judge.js';

export type JsonObject = Readonly<Record<string, JsonValue>>;

export function isObject(value: JsonValue): value is Record<string, JsonValue> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** What a value holds at a key of its own, if it has that key. */
export function memberOf(value: JsonObject, key: string): JsonValue | undefined {
  return Object.hasOwn(value, key) ? value[key] : undefined;
}

/** An object of some keys. None is set by assignment, which `__proto__` would not survive. */
export function objectOf(members: Iterable<readonly [string, JsonValue]>): JsonObject {
  return Object.fromEntries(members);
}

function isSameList(a: readonly JsonValue[], b: readonly JsonValue[]): boolean {
  return (
    a.length === b.length &&
    a.every((item, index) => {
      const other = b[index];
      return other !== undefined && isSame(item, other);
    })
  );
}

/** Whether two values are one JSON value. A number is what it is, so 0 and -0 are one. */
export function isSame(a: JsonValue, b: JsonValue): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return isSameList(a, b);
  }
  if (!isObject(a) || !isObject(b)) {
    return a === b;
  }
  const members = Object.entries(a);
  return (
    members.length === Object.keys(b).length &&
    members.every(([key, member]) => {
      const other = memberOf(b, key);
      return other !== undefined && isSame(member, other);
    })
  );
}

function joinedObjects(a: JsonObject, b: JsonObject): JsonValue | undefined {
  const members = new Map(Object.entries(a));
  for (const [key, member] of Object.entries(b)) {
    const already = members.get(key);
    const both = already === undefined ? member : joinedValues(already, member);
    if (both === undefined) {
      return undefined;
    }
    members.set(key, both);
  }
  return objectOf(members);
}

function joinedLists(a: readonly JsonValue[], b: readonly JsonValue[]): JsonValue | undefined {
  if (a.length !== b.length) {
    return undefined;
  }
  const items: JsonValue[] = [];
  for (const [index, item] of a.entries()) {
    const other = b[index];
    const both = other === undefined ? undefined : joinedValues(item, other);
    if (both === undefined) {
      return undefined;
    }
    items.push(both);
  }
  return items;
}

/**
 * What two shapes that both hold of a value produce together, or nothing if they cannot agree:
 * every key of either, and lists of one length item by item, as Zod joins an intersection.
 */
export function joinedValues(a: JsonValue, b: JsonValue): JsonValue | undefined {
  if (isObject(a) && isObject(b)) {
    return joinedObjects(a, b);
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return joinedLists(a, b);
  }
  return isSame(a, b) ? a : undefined;
}
