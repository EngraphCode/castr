/**
 * What was read beside the meaning, and what Castr supplied to it.
 *
 * None of it can be worked out from the rest of a model, and none of it is meaning. Two models
 * that differ only in their records mean the same, so whoever compares two models leaves the
 * record out. A writer may use it to say a thing as its source did, and never to say another.
 */

import type { DefinitionId } from './identity.js';
import type { Place } from './place.js';
import type { Step } from './step.js';

/** How a source spelt one reference: in which definition, to which, and in what words. */
export interface Spelling {
  readonly in: DefinitionId;
  readonly to: DefinitionId;
  readonly as: string;
}

/**
 * A fact the model holds that its source left unsaid, and how the reader came by it: the
 * text gives it outright, or it follows from another fact of the same part.
 */
export interface Unsaid {
  readonly of: DefinitionId;
  readonly fact:
    'servers' | 'required' | 'deprecated' | 'may-be-empty' | 'style' | 'explode' | 'reserved';
  readonly from: 'the text' | 'another fact of the part';
}

/**
 * What a source states and its format has a reader ignore: the name of the definition, of the
 * field or of the keyword, where the source has it, and why. It means nothing there, and to say
 * it of a part or of a shape would give it a meaning, or have a writer give it one. So a
 * keyword that only a later version defines, as `prefixItems` in a schema of Draft-07, is here
 * and never in `Said.extensions`.
 */
export interface Ignored {
  readonly name: string;
  readonly place: Place;
  readonly why:
    | 'a parameter of a header that other fields describe'
    | 'a header of a response that its content describes'
    /** Encoding Object, `headers`: "`Content-Type` is described separately and SHALL be ignored". */
    | 'a header of an encoding that its content type describes'
    /** Reference Object: "any properties added SHALL be ignored". */
    | 'a field beside a reference'
    /** A field of a parameter or a header that its format says only applies to others. */
    | 'a field that does not apply to a part carried here'
    | 'a keyword that the version of its document does not define';
}

/**
 * Where a source has one thing the model holds. A part that carries a shape, and the shape
 * itself, are at one place in the model and at two in the source, so each says which it is.
 *
 * What Castr supplied, or a caller of an edit gave, came from no source and is not here.
 */
export type Sourced =
  /** A part of a description. The document itself is the one whose place has no steps. */
  | { readonly thing: 'part'; readonly in: DefinitionId; readonly place: Place }
  /** A shape: the one a definition holds where there are no steps, or one inside it. */
  | {
      readonly thing: 'shape';
      readonly in: DefinitionId;
      readonly steps: readonly Step[];
      readonly place: Place;
    };

/**
 * An object whose source states no policy for unknown keys, and which Castr closed. The
 * closed model does not show it: the object is there as one its source closed. An object
 * Castr left as it stood is not here, for the model still says that its policy is unstated.
 */
export interface Supplied {
  readonly in: DefinitionId;
  readonly steps: readonly Step[];
}
