/**
 * What a model defines, and the resource it is defined in.
 */

import type { DefinitionId, ResourceId } from './identity.js';
import type { Shape } from './shape.js';

export interface Definition {
  readonly id: DefinitionId;
  /** Names its sources gave it; each resolves to this one definition. */
  readonly aliases: readonly string[];
  readonly shape: Shape;
}

export interface Resource {
  readonly id: ResourceId;
  /** Dynamic anchors this resource declares, kept apart from its static names. */
  readonly dynamicAnchors: ReadonlyMap<string, DefinitionId>;
}
