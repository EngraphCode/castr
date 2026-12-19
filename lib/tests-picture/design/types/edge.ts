/**
 * A reference, as resolved.
 */

import type { DefinitionId } from './identity.js';

/**
 * A reference, as resolved. How its source spelt it is not here: two spellings of one
 * reference are one edge, and the spelling is in the record.
 */
export interface Edge {
  readonly target:
    | { readonly state: 'resolved'; readonly to: DefinitionId }
    /** What its source calls a thing that the source does not declare. */
    | { readonly state: 'undeclared'; readonly name: string }
    | { readonly state: 'ambiguous'; readonly candidates: readonly DefinitionId[] };
}
