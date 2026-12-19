/**
 * What the text of a string holds.
 */

import type { HavingOne } from './at-least-one.js';
import type { MediaRange } from './media-range.js';
import type { Shape } from './shape.js';

/** How bytes are written as text: a way RFC 2045 or RFC 4648 names, or another by its name. */
type ContentEncoding =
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

/** What the content is, once it is decoded. */
interface ContentMedia {
  /** A media type and never a range of them, which `faultsIn` finds. */
  readonly type: MediaRange;
  /**
   * The content read as a value. It is held here because it says nothing where no media type is
   * stated (JSON Schema Validation 8.5). It is a place of its own: no key of the value that
   * holds the string is accounted for by it.
   */
  readonly shape?: Shape;
}

interface StringContent {
  /** Absent, the text is the content. */
  readonly written?: ContentEncoding;
  readonly media?: ContentMedia;
}

export interface WithContent {
  /**
   * What a string holds. It is said and never asserted: no string is refused for it, and nothing
   * is decoded (JSON Schema Validation 8.2). Of a value that is no string it says nothing. The
   * encoding and the media type are said together or apart, and are joined to no others.
   */
  readonly content?: HavingOne<StringContent>;
}
