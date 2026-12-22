/**
 * The ways in which a value of a shape, the step to a place, or what is said of an API says
 * nothing, or says a thing twice, that no type refuses.
 */

import type { FieldsOf } from './slice/grammar/field-name.js';
import type { TemplatePart } from './types/address.js';
import type { Edge } from './types/edge.js';
import type { Exact } from './types/exact.js';
import type { DefinitionId } from './types/identity.js';
import type { Kind } from './types/kind.js';
import type { Pattern } from './types/pattern.js';
import type { Step } from './types/step.js';

/** What a fault is in: something defined, or an API as a whole. */
export type FaultyPlace = { readonly of: 'api' } | { readonly of: Kind; readonly id: DefinitionId };

export type ValueFault =
  /** The digits of a second below 0, or a text of fewer characters than one that names a thing. */
  | {
      readonly fault: 'count of no format';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly name: string;
      readonly count: bigint;
    }
  /** Nothing is a multiple of 0, and a number below 0 says what the one above it says. */
  | {
      readonly fault: 'multiple of none';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly of: Exact;
    }
  /** Flags no regular expression has: one of them twice, or `u` with `v`. */
  | {
      readonly fault: 'flags of none';
      readonly kind: Kind;
      readonly id: DefinitionId;
      readonly pattern: Pattern;
    }
  /** A step by an index that is no whole number from 0, wherever it stands in a document. */
  | { readonly fault: 'step to no place'; readonly step: Step }
  | { readonly fault: 'one path twice'; readonly path: readonly TemplatePart[] }
  /** The letters of a header's name have no case, so two that differ in it alone are one. */
  | {
      readonly fault: 'one header twice';
      readonly kind: 'response' | 'media';
      readonly id: DefinitionId;
      readonly steps: readonly Step[];
    }
  /** One requirement that asks twice for one scheme, which a description keys by its name. */
  | {
      readonly fault: 'one scheme twice';
      readonly scheme: Edge['target'];
      readonly in: FaultyPlace;
    }
  /** A field that OpenAPI defines of an object, among those no format defines. */
  | {
      readonly fault: 'field only added';
      readonly object: FieldsOf;
      readonly name: string;
      readonly in: FaultyPlace;
    };
