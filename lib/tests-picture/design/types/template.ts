/**
 * A string written piece by piece.
 */

import type { AtLeastOne } from './at-least-one.js';
import type { Shape } from './shape.js';

/**
 * One piece: a text as it stands, or the text of a value that a shape accepts, and where it
 * may be left out, of none.
 *
 * A string is its own text; `null`, `true` and `false` are their names; and a number is its
 * digits, with a sign and a point where it has them, and no power of ten. A whole number has
 * no point. A value a shape lists is the one text that JavaScript gives it. An array and an
 * object have no text.
 */
export type Piece =
  | { readonly piece: 'text'; readonly text: string }
  | { readonly piece: 'value'; readonly shape: Shape; readonly presence: 'required' | 'optional' };

/** Any string that can be cut into these pieces, in this order, as Zod's `templateLiteral`. */
export interface Template {
  readonly kind: 'template';
  readonly pieces: AtLeastOne<Piece>;
}
