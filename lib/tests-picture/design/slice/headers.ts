/**
 * What OpenAPI says of a header's name: which of them it has its readers ignore, since
 * other fields say what those headers say, and that its letters have no case.
 */

import type { ParameterLocation } from '../model.js';
import { isSameHeader } from './grammar/header-name.js';

/**
 * Parameter Object, `name`: "If `in` is "header" and the `name` field is "Accept",
 * "Content-Type" or "Authorization", the parameter definition SHALL be ignored."
 */
const IGNORED_PARAMETERS = ['Accept', 'Content-Type', 'Authorization'];

/**
 * Response Object, `headers`: "If a response header is defined with the name
 * "Content-Type", it SHALL be ignored."
 */
const IGNORED_OF_RESPONSES = ['Content-Type'];

/** What tells one parameter from another. */
interface Named {
  readonly name: string;
  readonly location: ParameterLocation;
}

function isOneOf(names: readonly string[], header: string): boolean {
  return names.some((name) => isSameHeader(name, header));
}

export function isIgnoredOfRequest(name: string): boolean {
  return isOneOf(IGNORED_PARAMETERS, name);
}

export function isIgnoredOfResponse(name: string): boolean {
  return isOneOf(IGNORED_OF_RESPONSES, name);
}

export function isIgnoredParameter({ name, location }: Named): boolean {
  return location === 'header' && isIgnoredOfRequest(name);
}

/** Whether two parameters are one. The name of any but a header has case. */
export function isSameParameter(one: Named, other: Named): boolean {
  return (
    one.location === other.location &&
    (one.location === 'header' ? isSameHeader(one.name, other.name) : one.name === other.name)
  );
}

/** The names of headers that are each that of one before it. */
export function repeatedHeaders(names: readonly string[]): readonly string[] {
  return names.filter(
    (name, index) => names.findIndex((other) => isSameHeader(other, name)) < index,
  );
}
