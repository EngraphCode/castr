/**
 * What decides a choice made by one key.
 */

import type { Constant } from './constant.js';

/** What the key may hold to choose a branch, or that the key is not there. */
export type Deciding =
  | Extract<Constant, { readonly kind: 'null' | 'boolean' | 'number' | 'string' }>
  | { readonly kind: 'absent' };
