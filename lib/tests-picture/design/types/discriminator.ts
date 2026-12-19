/**
 * The key that OpenAPI says tells schemas apart.
 */

import type { Extensions } from './extensions.js';
import type { Shape } from './shape.js';

/** One schema, by an edge to it. Its source may have written a name or a URI reference. */
type Named = Extract<Shape, { readonly kind: 'reference' }>;

/**
 * Which key tells the schemas of a choice apart, or those built on this one by `allOf`, as
 * OpenAPI's discriminator does. It is a hint for a reader, and never changes whether a value
 * is accepted: a choice that the key decides is `ByKey`.
 *
 * A value that is in no mapping is the name of a schema: that is so of every discriminator,
 * and is not stated here. A mapping that is absent and one that is empty are one value.
 */
export interface Discriminator {
  readonly key: string;
  /** The schema that each value of the key names, where its source says so. */
  readonly mapping: ReadonlyMap<string, Named>;
  /** The schema where the key is absent, or where its value names none. */
  readonly otherwise?: Named;
  readonly extensions: Extensions;
}
