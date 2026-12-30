/**
 * A reference, as resolved.
 */

import type { DefinitionId } from './identity.js';
import type { Kind } from './kind.js';

/** What a source calls a thing. One text is a name in one field, and an address in another. */
type Called =
  | { readonly by: 'name'; readonly name: string }
  | { readonly by: 'reference'; readonly reference: string };

/**
 * A reference, as resolved. How its source spelt it is not here: two spellings of one
 * reference are one edge, and the spelling is in the record.
 *
 * An edge that says no more than this stands inside a shape. It leads to a shape, for a shape
 * refers to nothing else.
 */
export interface Edge {
  readonly target:
    | { readonly state: 'resolved'; readonly to: DefinitionId }
    /** A thing its source does not declare, as the source calls it. */
    | { readonly state: 'undeclared'; readonly called: Called }
    | { readonly state: 'ambiguous'; readonly candidates: readonly DefinitionId[] };
}

/** A reference from anywhere else, which says what kind of thing it leads to. */
export interface EdgeTo<K extends Kind> extends Edge {
  readonly kind: K;
}
