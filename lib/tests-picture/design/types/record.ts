/**
 * What was read beside the meaning.
 */

import type { Place } from '../slice/read/source.js';

import type { DefinitionId } from './identity.js';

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
