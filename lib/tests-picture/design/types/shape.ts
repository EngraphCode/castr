/**
 * A shape: the join of every kind of shape there is.
 *
 * A concept with a file of its own is joined by one line of the union, naming its type.
 */

import type { ByKind } from './by-kind.js';
import type { Constant } from './constant.js';
import type { Edge } from './edge.js';
import type { RestShape } from './object.js';
import type { Said } from './said.js';

export type Shape =
  | { readonly kind: 'every' }
  | { readonly kind: 'none' }
  | { readonly kind: 'by-kind'; readonly kinds: ByKind }
  | { readonly kind: 'values'; readonly values: readonly Constant[] }
  /**
   * Every branch must accept. `unknownKeys: 'together'` is a Zod intersection: a side
   * that is an object does not refuse or drop a key another side accounts for.
   */
  | { readonly kind: 'all'; readonly of: readonly Shape[]; readonly unknownKeys?: 'together' }
  | { readonly kind: 'some'; readonly of: readonly Shape[] }
  | { readonly kind: 'one'; readonly of: readonly Shape[] }
  | { readonly kind: 'first'; readonly of: readonly Shape[] }
  | { readonly kind: 'not'; readonly of: Shape }
  | {
      readonly kind: 'when';
      readonly test: Shape;
      readonly then?: Shape;
      readonly otherwise?: Shape;
    }
  | { readonly kind: 'reference'; readonly edge: Edge }
  | { readonly kind: 'reference-in-scope'; readonly anchor: string; readonly edge: Edge }
  | {
      readonly kind: 'rest-of';
      readonly over: Shape;
      readonly keys?: RestShape;
      readonly items?: Shape;
    }
  /** A default: an absent value becomes `value`, checked against `of` first or not. */
  | {
      readonly kind: 'absent-becomes';
      readonly of: Shape;
      readonly value: Constant;
      readonly checked: boolean;
    }
  | { readonly kind: 'said'; readonly said: Said; readonly of: Shape };
