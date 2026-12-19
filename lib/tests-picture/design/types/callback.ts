/**
 * Requests an API’s provider may send back.
 */

import type { Extensions } from './extensions.js';
import type { Runtime } from './runtime.js';
import type { Use } from './use.js';

/** Requests an API's provider may send back, each to an address made at run time. */
export interface Callback {
  readonly calls: readonly {
    readonly to: readonly (string | Runtime)[];
    readonly item: Use<'path-item'>;
  }[];
  readonly extensions: Extensions;
}
