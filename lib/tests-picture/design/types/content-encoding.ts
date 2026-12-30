/**
 * How the bytes that a string holds are written as text.
 */

/** How bytes are written as text: a way RFC 2045 or RFC 4648 names, or another by its name. */
export type ContentEncoding =
  | {
      readonly encoding:
        | '7bit'
        | '8bit'
        | 'binary'
        | 'quoted-printable'
        | 'base64'
        | 'base64url'
        | 'base32'
        | 'base32hex'
        | 'base16';
    }
  /**
   * In small letters, for the case of a name says nothing (RFC 2045, section 6.1). One of the
   * names above is a fault.
   */
  | { readonly encoding: 'other'; readonly token: string };
