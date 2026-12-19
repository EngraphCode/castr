/**
 * What a shape says of strings.
 */

import type { Format } from './format.js';
import type { Pattern } from './pattern.js';

/** Counts are whole numbers, never negative, held as `bigint`. */
export interface StringPart {
  /** biginted in code points. */
  readonly length?: { readonly least?: bigint; readonly most?: bigint };
  readonly patterns?: readonly Pattern[];
  readonly format?: Format;
}
