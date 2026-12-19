/**
 * A use of a part.
 */

import type { HavingOne } from './at-least-one.js';
import type { Edge } from './edge.js';
import type { Words } from './words.js';

/** A use of a part: an edge to it, and words that replace the part's own where given. */
export interface Use {
  readonly edge: Edge;
  readonly instead?: HavingOne<Words>;
}
