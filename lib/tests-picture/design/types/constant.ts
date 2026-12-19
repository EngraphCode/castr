/**
 * A value a schema states.
 */

import type { Exact } from './exact.js';

/** A value a schema states: a JSON value whose numbers are exact. */
export type Constant =
  | { readonly kind: 'null' }
  | { readonly kind: 'boolean'; readonly value: boolean }
  | { readonly kind: 'number'; readonly value: Exact }
  | { readonly kind: 'string'; readonly value: string }
  | { readonly kind: 'array'; readonly items: readonly Constant[] }
  | { readonly kind: 'object'; readonly members: ReadonlyMap<string, Constant> };
