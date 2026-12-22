/**
 * What a shape says of strings.
 */

import type { StringFormat } from './format.js';
import type { Pattern } from './pattern.js';

/** Counts are whole numbers, never negative, held as `bigint`. */
export interface StringPart {
  /**
   * Counted in code points. Of content that is bytes and no text, which its media type says,
   * counted in octets.
   */
  readonly length?: { readonly least?: bigint; readonly most?: bigint };
  readonly patterns?: readonly Pattern[];
  readonly format?: StringFormat;
}
