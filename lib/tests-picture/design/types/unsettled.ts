/**
 * What the text of a format leaves without one meaning.
 */

import type { DefinitionId } from './identity.js';

/**
 * A construct that a source holds and whose effect the text of its format leaves to its reader:
 * any of several ways complies (OpenAPI 3.2.1, "Undefined and Implementation-Defined
 * Behavior"). It is held as it was stated, and no meaning is chosen for it: this says that
 * readers of the source may differ. What can be worked out from the model is never recorded
 * here: `coverage-map/worked-out.ts` lists those constructs, and what each is worked out from.
 * Every construct that the same clause calls undefined is one of those.
 */
export interface Unsettled {
  readonly of: DefinitionId;
  readonly construct:
    /** OpenAPI Description Structure: a document "with a different Object at the root". */
    | 'a document that is a part alone'
    /** Resolving Implicit Connections: a name used in a document that is not the entry. */
    | 'a name used outside the entry'
    /** Conflicts Between Field Types and Reference Contexts. */
    | 'one value read as two kinds'
    /** Discriminator Object: "both a valid schema name and a valid relative URI reference". */
    | 'a choice by what is a name and an address';
}
