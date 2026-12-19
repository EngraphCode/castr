/**
 * What a shape says of arrays.
 */

import type { Shape } from './shape.js';

export interface ArrayPart {
  readonly positions?: readonly Shape[];
  readonly after: Shape | 'unstated';
  /** A test: how many items must satisfy the shape. */
  readonly contains?: { readonly shape: Shape; readonly least: bigint; readonly most?: bigint };
  readonly length?: { readonly least?: bigint; readonly most?: bigint };
  readonly distinct?: true;
}
