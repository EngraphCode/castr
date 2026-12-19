/**
 * What names a resource and a definition.
 */

import type { Step } from './step.js';

/** A resource: a document, or a part of one that its source gave an identifier of its own. */
export interface ResourceId {
  readonly resource: string;
}

export interface DefinitionId {
  readonly resource: ResourceId;
  readonly place: readonly Step[];
}
