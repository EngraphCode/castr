/**
 * What a model defines, and the resource it is defined in.
 */

import type { Alias } from './alias.js';
import type { DefinitionId, ResourceId } from './identity.js';
import type { Shape } from './shape.js';

export interface Definition {
  readonly id: DefinitionId;
  /** Other names its sources gave it; each resolves to this one definition. */
  readonly aliases: readonly Alias[];
  readonly shape: Shape;
}

export interface Resource {
  readonly id: ResourceId;
  /** Dynamic anchors this resource declares, kept apart from its static names. */
  readonly dynamicAnchors: ReadonlyMap<string, DefinitionId>;
  /**
   * The vocabularies it declares, by their identifiers, and whether whoever reads a schema
   * written in it must know each. It says so of those schemas, and nothing of what it accepts
   * itself. One that declares none is not one that says nothing.
   */
  readonly vocabularies?: ReadonlyMap<string, boolean>;
}
