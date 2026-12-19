/**
 * The half of a model that holds an API’s boundaries.
 */

import type { Api } from './api.js';
import type { AtLeastOne } from './at-least-one.js';
import type { Documents } from './documents.js';
import type { PartDefinition } from './part.js';
import type { Unsaid } from './record.js';
import type { Unsettled } from './unsettled.js';

/** The boundary half of a model. */
export interface Boundaries {
  readonly api: Api;
  readonly parts: readonly PartDefinition[];
  /** Absent where it is one document, and where that was got is not known. */
  readonly documents?: Documents;
  /**
   * What was read beside the meaning. Two descriptions whose API and parts are equal are
   * one value, whatever their records say.
   */
  readonly record: {
    readonly unsaid: readonly Unsaid[];
    /** Constructs whose effect the format leaves open. Absent where none was met. */
    readonly unsettled?: AtLeastOne<Unsettled>;
    /** The version of its format that a source says it is in. */
    readonly version?: string;
  };
}
