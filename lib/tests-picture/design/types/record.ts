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
export interface Written {
  readonly in: DefinitionId;
  readonly to: DefinitionId;
  readonly as: string;
}

/**
 * A fact the model holds that its source left unsaid, and how the reader came by it: the
 * text gives it outright, it follows from another fact of the same part, or it is read
 * from the shape the part applies to.
 */
export interface Unsaid {
  readonly of: DefinitionId;
  readonly fact:
    | 'servers'
    | 'required'
    | 'deprecated'
    | 'may-be-empty'
    | 'style'
    | 'explode'
    | 'reserved'
    | 'media-ranges';
  readonly from: 'the text' | 'another fact of the part' | 'the shape it applies to';
}

/** A definition its format has a reader ignore: its name, and where its source has it. */
export interface Ignored {
  readonly name: string;
  readonly place: Place;
  readonly why:
    | 'a parameter of a header that other fields describe'
    | 'a header of a response that its content describes';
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
