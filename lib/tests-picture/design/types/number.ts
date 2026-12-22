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
  /**
   * A multiple as Zod tests it, in doubles: the quotient is within four epsilons of a whole
   * number, or within four of itself where it is greater than 1. Each double that is a
   * multiple is one, and so are some that are not.
   */
  readonly nearMultipleOf?: Exact;
  readonly format?: NumberFormat;
}
