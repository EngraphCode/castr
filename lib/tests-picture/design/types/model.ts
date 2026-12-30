/**
 * The half of a model that holds shapes, definitions and the edges between them.
 */

import type { Definition, Resource } from './definition.js';
import type { DefinitionId } from './identity.js';
import type { Ignored, Sourced, Spelling, Supplied } from './record.js';

export interface Model {
  readonly definitions: readonly Definition[];
  readonly resources: readonly Resource[];
  /** The definition a value is read against. */
  readonly entry: DefinitionId;
  /**
   * What was read beside the meaning. Two models whose definitions, resources and entry
   * are equal are one value, whatever their records say.
   */
  readonly record: {
    readonly written: readonly Spelling[];
    /** Where each thing came from. Empty where the model was read from no text. */
    readonly places: readonly Sourced[];
    /** The closures Castr supplied. */
    readonly closed: readonly Supplied[];
    /** What its source states and its format has a reader ignore. */
    readonly ignored: readonly Ignored[];
  };
}
