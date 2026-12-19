/**
 * The ways in which what a document defines, as far as where it is and what it is called, does
 * not hold together.
 */

import type { DefinitionId, ResourceId } from './types/identity.js';
import type { Part, Reusable } from './types/part.js';

/** The kinds of thing a document defines, which `root.ts` calls a `Kind`. */
export type DefinedKind = 'shape' | Part['part'];

/** A fault of the places, the names and the documents of what is defined. */
export type DefinitionFault =
  | { readonly fault: 'defined twice'; readonly kind: DefinedKind; readonly id: DefinitionId }
  | {
      readonly fault: 'anchor of nothing';
      readonly resource: ResourceId;
      readonly anchor: string;
      readonly to: DefinitionId;
    }
  /** One kind of thing, filed under one name by one document at two places. */
  | {
      readonly fault: 'one name for two';
      readonly kind: DefinedKind;
      readonly name: string;
      readonly in: ResourceId;
    }
  /** A use of a part filed under a name, with no words of its own: an alias says the same. */
  | { readonly fault: 'only another name'; readonly kind: Reusable; readonly id: DefinitionId }
  /** A use of a part that comes back to itself, so that there is no part. */
  | { readonly fault: 'use of itself'; readonly kind: Reusable; readonly id: DefinitionId }
  | { readonly fault: 'resource not held'; readonly resource: ResourceId }
  | { readonly fault: 'one document twice'; readonly resource: ResourceId }
  | { readonly fault: 'two versions'; readonly resource: ResourceId };
