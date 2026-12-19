/**
 * The half of a model that holds an API’s boundaries.
 */

import type { Api } from './api.js';
import type { PartDefinition } from './part.js';
import type { Unsaid } from './record.js';

/** The boundary half of a model. */
export interface Boundaries {
  readonly api: Api;
  readonly parts: readonly PartDefinition[];
  /**
   * What was read beside the meaning. Two descriptions whose API and parts are equal are
   * one value, whatever their records say.
   */
  readonly record: {
    readonly unsaid: readonly Unsaid[];
    /** The version of its format that a source says it is in. */
    readonly version?: string;
  };
}
