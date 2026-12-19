/**
 * What a shape says of numbers.
 */

import type { Exact } from './exact.js';
import type { NumberFormat } from './format.js';

export interface Bound {
  readonly value: Exact;
  readonly exclusive: boolean;
}

export interface NumberPart {
  readonly whole?: true;
  readonly least?: Bound;
  readonly most?: Bound;
  readonly multipleOf?: Exact;
  readonly format?: NumberFormat;
}
