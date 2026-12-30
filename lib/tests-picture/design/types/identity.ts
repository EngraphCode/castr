/**
 * What names a resource and a definition.
 */

import type { Step } from './step.js';

/** A resource: a document, or a part of one that its source gave an identifier of its own. */
export type ResourceId =
  | { readonly resource: 'identified'; readonly as: string }
  /** The document a description begins in, where nothing says its address. It is one alone. */
  | { readonly resource: 'of no known address' };

export interface DefinitionId {
  readonly resource: ResourceId;
  readonly place: readonly Step[];
}
