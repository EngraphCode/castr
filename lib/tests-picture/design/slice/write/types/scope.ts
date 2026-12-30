/**
 * What every family of the type writer is given.
 */

import type { TypeNode } from 'typescript';

import type { DefinitionId, Shape } from '../../../model.js';
import type { ModelPlace, Written } from '../refusal.js';

export interface Scope {
  /** Writes a shape inside the one being written. */
  readonly write: (shape: Shape, at: ModelPlace) => Written<TypeNode>;
  /** The type by which the module names a definition. */
  readonly refer: (to: DefinitionId, at: ModelPlace) => Written<TypeNode>;
}
