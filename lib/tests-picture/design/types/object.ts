/**
 * What a shape says of objects.
 */

import type { Pattern } from './pattern.js';
import type { Shape } from './shape.js';

/**
 * What a shape does with a key or an item nothing else accounts for: a shape it must
 * satisfy (`none` closes, `every` opens), or `dropped`, which accepts any and produces none.
 */
export type RestShape = Shape | 'dropped';

export interface Field {
  readonly presence: 'required' | 'optional';
  readonly shape: Shape;
}

export interface ObjectPart {
  readonly fields?: ReadonlyMap<string, Field>;
  readonly patterns?: readonly { readonly pattern: Pattern; readonly shape: Shape }[];
  /**
   * Keys that must be present and have no field: the presence of a field says it of a key
   * that has one, and a key in both is a fault. Naming a key here does not account for it.
   */
  readonly required?: ReadonlySet<string>;
  /** A shape every key must satisfy, as a string. A test. */
  readonly names?: Shape;
  readonly rest: RestShape | 'unstated';
  readonly count?: { readonly least?: bigint; readonly most?: bigint };
}
