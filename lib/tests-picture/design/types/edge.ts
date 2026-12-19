/**
 * A reference, as resolved.
 */

import type { DefinitionId } from './identity.js';

/** What a source calls a thing. One text is a name in one field, and an address in another. */
type Called =
  | { readonly by: 'name'; readonly name: string }
  | { readonly by: 'reference'; readonly reference: string };

/**
 * A reference, as resolved. How its source spelt it is not here: two spellings of one
 * reference are one edge, and the spelling is in the record.
 */
export interface Edge {
  readonly target:
    | { readonly state: 'resolved'; readonly to: DefinitionId }
    /** A thing its source does not declare, as the source calls it. */
    | { readonly state: 'undeclared'; readonly called: Called }
    | { readonly state: 'ambiguous'; readonly candidates: readonly DefinitionId[] };
}
