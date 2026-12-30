/**
 * A note and a link, said of a shape.
 */

import type { Link } from './link.js';

export interface Noted {
  /**
   * Words for whoever maintains the schema, and for no one who uses it. They are never an
   * annotation, so no output shows them as one (JSON Schema core 8.3).
   */
  readonly note?: string;
  /** Where a person can read more. */
  readonly more?: Link;
}
