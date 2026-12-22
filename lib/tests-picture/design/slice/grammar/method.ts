/**
 * The text of an HTTP method: the name a description files it under, or the token itself
 * where no format names the method.
 */

import type { Method } from '../../model.js';
import { nothingElse } from '../../nothing-else.js';

/** Each method the formats name, and the token it is sent as. */
const SENT_AS: Readonly<Record<Exclude<Method['method'], 'other'>, string>> = {
  get: 'GET',
  put: 'PUT',
  post: 'POST',
  delete: 'DELETE',
  options: 'OPTIONS',
  head: 'HEAD',
  patch: 'PATCH',
  trace: 'TRACE',
  query: 'QUERY',
};

const NAMED: ReadonlySet<string> = new Set([...Object.keys(SENT_AS), ...Object.values(SENT_AS)]);

/** Whether a token is of a method the formats name, by that name or as it is sent. */
export function isNamedMethod(token: string): boolean {
  return NAMED.has(token);
}

export function printMethod(method: Method): string {
  if (method.method === 'other') {
    const { method: _other, token, ...left } = method;
    nothingElse(left);
    return token;
  }
  const { method: name, ...left } = method;
  nothingElse(left);
  return name;
}
