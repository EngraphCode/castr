/**
 * How the parts of a body are written.
 */

import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Styled } from './styled.js';
import type { Use } from './use.js';

/**
 * How one part of a multipart or form body is written. Its mode is meaning: stating any
 * of a style's three facts makes the part styled, and stating none makes it media.
 */
interface Encoding {
  readonly as:
    | { readonly mode: 'media'; readonly ranges: readonly MediaRange[] }
    | { readonly mode: 'styled'; readonly styled: Styled };
  readonly headers: ReadonlyMap<string, Use>;
  readonly within?: Encodings;
  readonly extensions: Extensions;
}

/** Encodings for the parts of a body, by the name of a property or by position. */
export type Encodings =
  | { readonly by: 'name'; readonly names: ReadonlyMap<string, Encoding> }
  | { readonly by: 'position'; readonly positions: readonly Encoding[]; readonly after?: Encoding };
