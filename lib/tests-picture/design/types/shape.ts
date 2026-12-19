/**
 * A shape: the join of every kind of shape there is.
 *
 * A concept with a file of its own is joined by one line of the union, naming its type.
 *
 * No value is `none` and every value is `every`, and neither has a second form: a shape by
 * kind names a kind, and a list of values or of shapes is never empty.
 */

import type { AtLeastOne, HavingOne } from './at-least-one.js';
import type { ByKey } from './by-key.js';
import type { ByKind } from './by-kind.js';
import type { Constant } from './constant.js';
import type { Edge } from './edge.js';
import type { RestShape } from './object.js';
import type { Said } from './said.js';
import type { Template } from './template.js';
import type { Tested } from './tested.js';

/**
 * A shape of which nothing is said. What is said of one shape is said once, so that no
 * writer chooses between two things said of it.
 */
export type Bare = Exclude<Shape, { readonly kind: 'said' }>;

export type Shape =
  | { readonly kind: 'every' }
  | { readonly kind: 'none' }
  | { readonly kind: 'by-kind'; readonly kinds: HavingOne<ByKind> }
  | { readonly kind: 'values'; readonly values: AtLeastOne<Constant> }
  /**
   * Every branch must accept. `unknownKeys: 'together'` is a Zod intersection: a side
   * that is an object does not refuse or drop a key another side accounts for.
   */
  | { readonly kind: 'all'; readonly of: AtLeastOne<Shape>; readonly unknownKeys?: 'together' }
  | { readonly kind: 'some'; readonly of: AtLeastOne<Shape> }
  | { readonly kind: 'one'; readonly of: AtLeastOne<Shape> }
  | { readonly kind: 'first'; readonly of: AtLeastOne<Shape> }
  | ByKey
  | { readonly kind: 'not'; readonly of: Shape }
  | {
      readonly kind: 'when';
      readonly test: Shape;
      readonly then?: Shape;
      readonly otherwise?: Shape;
    }
  | Template
  | Tested
  | { readonly kind: 'reference'; readonly edge: Edge }
  | { readonly kind: 'reference-in-scope'; readonly anchor: string; readonly edge: Edge }
  | {
      readonly kind: 'rest-of';
      readonly over: Shape;
      readonly keys?: RestShape;
      readonly items?: Shape;
    }
  /**
   * A default: an absent value becomes `value`, checked against `of` first or not. What is
   * said is said of the whole, never of `of`.
   */
  | {
      readonly kind: 'absent-becomes';
      readonly of: Bare;
      readonly value: Constant;
      readonly checked: boolean;
    }
  | { readonly kind: 'said'; readonly said: Said; readonly of: Bare };
