/**
 * A link for a person to follow.
 */

import type { Extensions } from './extensions.js';

/** A link for a person to follow. Castr never resolves it. */
export interface Link {
  readonly url: string;
  readonly description?: string;
  readonly extensions: Extensions;
}
