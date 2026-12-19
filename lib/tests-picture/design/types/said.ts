/**
 * What is said of a shape: the join of every fact that changes nothing a shape accepts.
 *
 * A concept with a file of its own is joined by naming its interface after `extends`.
 */

import type { Constant } from './constant.js';
import type { Discriminator } from './discriminator.js';
import type { Extensions } from './extensions.js';
import type { Noted } from './note.js';
import type { InXml } from './xml.js';

/** What a source says about a shape without changing what it accepts. */
export interface Said extends InXml, Noted {
  readonly title?: string;
  readonly description?: string;
  readonly default?: Constant;
  /**
   * Values its source gives as examples, in its order. A single example is a list of one,
   * and one that is an array is one value, not several.
   */
  readonly examples?: readonly Constant[];
  readonly deprecated?: true;
  /**
   * Keywords that no format in force defines, by name, whether or not the name says so by
   * starting with `x-`. Absent where there are none.
   */
  readonly extensions?: Extensions;
  /**
   * The name of a format that decides nothing of this shape: one no specification of its
   * source defines, one that is for another kind of value, or one that is only a hint.
   */
  readonly format?: string;
  readonly direction?: 'read-only' | 'write-only';
  readonly discriminator?: Discriminator;
}
