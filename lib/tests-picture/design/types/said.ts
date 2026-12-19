/**
 * What is said of a shape: the join of every fact that changes nothing a shape accepts.
 *
 * A concept with a file of its own is joined by naming its interface after `extends`.
 */

import type { Constant } from './constant.js';

/** What a source says about a shape without changing what it accepts. */
export interface Said {
  readonly title?: string;
  readonly description?: string;
  readonly default?: Constant;
  /**
   * Values its source gives as examples, in its order. A single example is a list of one,
   * and one that is an array is one value, not several.
   */
  readonly examples?: readonly Constant[];
  readonly deprecated?: true;
  readonly direction?: 'read-only' | 'write-only';
}
