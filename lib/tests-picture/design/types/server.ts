/**
 * Where an API is served.
 */

import type { TemplatePart } from './address.js';
import type { AtLeastOne } from './at-least-one.js';
import type { Extensions } from './extensions.js';

export interface Server {
  readonly address: readonly TemplatePart[];
  readonly name?: string;
  readonly description?: string;
  readonly variables: ReadonlyMap<
    string,
    {
      readonly default: string;
      readonly allowed?: AtLeastOne<string>;
      readonly description?: string;
      readonly extensions: Extensions;
    }
  >;
  readonly extensions: Extensions;
}
