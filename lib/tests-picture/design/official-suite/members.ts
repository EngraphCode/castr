/**
 * The members of a raw schema, each of the kind its keyword takes. One of another kind throws:
 * the tests here are of what schemas mean, and not of schemas that are none.
 */

import type { JsonValue } from '../../refusals/judge.js';

import { exactOfDouble } from '../exact.js';
import type { Exact } from '../model.js';

export type JsonObject = Record<string, JsonValue>;

export function isObject(value: JsonValue | undefined): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A member the object itself has, whatever its name. */
export function own(schema: JsonObject, key: string): JsonValue | undefined {
  return Object.hasOwn(schema, key) ? schema[key] : undefined;
}

function notOf(key: string, kind: string): never {
  throw new TypeError(`\`${key}\` does not hold ${kind}`);
}

export function textIn(schema: JsonObject, key: string): string | undefined {
  const value = own(schema, key);
  return value === undefined || typeof value === 'string' ? value : notOf(key, 'a string');
}

function numeralIn(schema: JsonObject, key: string): number | undefined {
  const value = own(schema, key);
  return value === undefined || typeof value === 'number' ? value : notOf(key, 'a number');
}

export function numberIn(schema: JsonObject, key: string): Exact | undefined {
  const value = numeralIn(schema, key);
  return value === undefined ? undefined : exactOfDouble(value);
}

export function countIn(schema: JsonObject, key: string): bigint | undefined {
  const value = numeralIn(schema, key);
  return value === undefined ? undefined : BigInt(value);
}

/** A least and a most count, where either is stated. */
export function rangeIn(
  schema: JsonObject,
  leastKey: string,
  mostKey: string,
): { readonly least?: bigint; readonly most?: bigint } | undefined {
  const least = countIn(schema, leastKey);
  const most = countIn(schema, mostKey);
  return least === undefined && most === undefined
    ? undefined
    : { ...(least !== undefined && { least }), ...(most !== undefined && { most }) };
}

export function listIn(schema: JsonObject, key: string): readonly JsonValue[] | undefined {
  const value = own(schema, key);
  return value === undefined || Array.isArray(value) ? value : notOf(key, 'a list');
}

/** The strings of a list. */
export function textsOf(value: JsonValue | undefined, key: string): readonly string[] {
  if (value === undefined) {
    return [];
  }
  const texts = Array.isArray(value) ? value : [value];
  return texts.map((text) => (typeof text === 'string' ? text : notOf(key, 'strings')));
}

/** What a member that is an object holds under each name. */
export function entriesIn(
  schema: JsonObject,
  key: string,
): readonly (readonly [string, JsonValue])[] {
  const value = own(schema, key);
  if (value === undefined) {
    return [];
  }
  return isObject(value) ? Object.entries(value) : notOf(key, 'an object');
}
