/**
 * A shape whose values are tested again once they are produced.
 */

import type { Shape } from './shape.js';

/**
 * What `of` produces must be accepted by `by`, as under a check of Zod on a property. `by`
 * sees a default that `of` filled and no key that it dropped. It is a test: it accounts for
 * no key, and what it would produce is not used.
 */
export interface Tested {
  readonly kind: 'tested';
  readonly of: Shape;
  readonly by: Shape;
}
