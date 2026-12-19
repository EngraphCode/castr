/**
 * A choice decided by the value of one key.
 */

import type { AtLeastOne } from './at-least-one.js';
import type { Constant } from './constant.js';
import type { Shape } from './shape.js';

/** What the key may hold to choose a branch, or that the key is not there. */
export type Deciding =
  | Extract<Constant, { readonly kind: 'null' | 'boolean' | 'number' | 'string' }>
  | { readonly kind: 'absent' };

/** A branch, and what the key must hold for it. A value that chooses two branches is a fault. */
interface KeyedBranch {
  readonly on: AtLeastOne<Deciding>;
  readonly shape: Shape;
}

/**
 * A choice decided by one key, as Zod's `discriminatedUnion` is. It takes an object and no
 * other value, and looks at the key before any branch: the branch that its value chooses
 * decides alone, and what another would have accepted is never asked.
 *
 * OpenAPI's discriminator is not this. It decides nothing, and is said of a shape.
 */
export interface ByKey {
  readonly kind: 'by-key';
  readonly key: string;
  readonly branches: AtLeastOne<KeyedBranch>;
  /** What is done where the key chooses no branch. */
  readonly otherwise: 'refuse' | 'the first that accepts';
}
