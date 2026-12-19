/**
 * The name of a way to write bytes as text, as `contentEncoding` states it.
 */

import type { Shape } from '../../model.js';

type Said = Extract<Shape, { readonly kind: 'said' }>['said'];
type ContentEncoding = NonNullable<NonNullable<Said['content']>['written']>;

/** Each way RFC 2045 or RFC 4648 names. */
const NAMED: Readonly<Record<Exclude<ContentEncoding['encoding'], 'other'>, true>> = {
  '7bit': true,
  '8bit': true,
  binary: true,
  'quoted-printable': true,
  base64: true,
  base64url: true,
  base32: true,
  base32hex: true,
  base16: true,
};

/** Whether a token is of a way the RFCs name. Its case says nothing (RFC 2045, section 6.1). */
export function isNamedEncoding(token: string): boolean {
  return Object.hasOwn(NAMED, token.toLowerCase());
}
