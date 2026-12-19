/**
 * How the parts of a body are written.
 */

import type { AtLeastOne } from './at-least-one.js';
import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Styled } from './styled.js';
import type { UsesByName } from './use.js';

/**
 * How one part of a multipart or form body is written. One encoding may serve content of
 * several media types, and which of its two facts holds is settled for each of them.
 */
interface Encoding {
  /**
   * The style of the part, where any of a style's three facts is stated. In
   * `application/x-www-form-urlencoded` and `multipart/form-data` it holds and `ranges` does
   * not; in content of any other type it is ignored.
   */
  readonly styled?: Styled;
  /**
   * The media types the part may be of. Absent where none is stated: what a reader then takes
   * the part to be follows from its shape, and the formats do not settle it for every shape.
   */
  readonly ranges?: AtLeastOne<MediaRange>;
  readonly headers: UsesByName<'header'>;
  readonly within?: Encodings;
  readonly extensions: Extensions;
}

/** Encodings for the parts of a body, by the name of a property or by position. */
export type Encodings =
  | { readonly by: 'name'; readonly names: ReadonlyMap<string, Encoding> }
  | { readonly by: 'position'; readonly positions: readonly Encoding[]; readonly after?: Encoding };
