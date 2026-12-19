/**
 * What the text of a format leaves without one meaning.
 */

import type { DefinitionId } from './identity.js';

/**
 * A construct that a source holds and whose effect the text of its format does not settle. It
 * is held as it was stated, and no meaning is chosen for it: this says that readers of the
 * source may differ. OpenAPI 3.2.1 tells two cases apart, in "Undefined and
 * Implementation-Defined Behavior": what is undefined may contradict the specification, and
 * what is left to its reader is any of several ways that all comply. Each construct has one
 * status, so it is in one list. What can be worked out from the model is never recorded here:
 * `coverage-map/worked-out.ts` lists those constructs, and what each is worked out from.
 */
export type Unsettled =
  | {
      readonly of: DefinitionId;
      readonly status: 'undefined';
      readonly construct:
        /** Encoding Object: `Content-Transfer-Encoding` that disallows its `contentEncoding`. */
        | 'two transfer encodings that disagree'
        /** Discriminator Object: a configuration "that is not described above". */
        | 'a key that chooses in a form not described'
        /** Discriminator Object, 3.1 only: "the behavior when the property is absent". */
        | 'a key that chooses and may be absent';
    }
  | {
      readonly of: DefinitionId;
      readonly status: 'left to its reader';
      readonly construct:
        /** OpenAPI Description Structure: a document "with a different Object at the root". */
        | 'a document that is a part alone'
        /** Resolving Implicit Connections: a name used in a document that is not the entry. */
        | 'a name used outside the entry'
        /** Conflicts Between Field Types and Reference Contexts. */
        | 'one value read as two kinds'
        /** Discriminator Object: "both a valid schema name and a valid relative URI reference". */
        | 'a choice by what is a name and an address';
    };
