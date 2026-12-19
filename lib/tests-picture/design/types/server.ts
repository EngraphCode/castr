/**
 * Where an API is served.
 */

import type { TemplatePart } from './address.js';
import type { Extensions } from './extensions.js';

export interface Server {
  /** The address's own text, which a writer gives back. `address` is its parts. */
  readonly template: string;
  readonly address: readonly TemplatePart[];
  readonly name?: string;
  readonly description?: string;
  readonly variables: ReadonlyMap<
    string,
    {
      readonly default: string;
      readonly allowed?: readonly string[];
      readonly description?: string;
      readonly extensions: Extensions;
    }
  >;
  readonly extensions: Extensions;
}
