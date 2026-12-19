/**
 * The ways in which what is said of an API's boundaries has no meaning.
 */

import type { TemplatePart } from './types/address.js';
import type { DefinitionId } from './types/identity.js';
import type { Part } from './types/part.js';
import type { Step } from './types/step.js';

/** A value that a part's type cannot refuse and that says nothing, or says two things. */
export type PartFault =
  | {
      readonly fault:
        /** The whole query is one value of one media type, and no style writes it. */
        | 'whole query by style'
        | 'not required in a path'
        | 'empty outside the query'
        /** Each place a value is carried in has styles of its own. */
        | 'style of another place'
        /** Another parameter of the query, stated beside its whole, says a piece of it again. */
        | 'query beside the whole query'
        | 'one media type twice'
        | 'one status twice'
        | 'one method twice'
        /** A tag that stands under itself, at once or by way of others. */
        | 'its own parent'
        /** Text that is read at run time wherever it stands, held as if it were not. */
        | 'a reading held as text'
        /** Text between two readings that is in several pieces, or in an empty one. */
        | 'text in pieces'
        /** The name of an HTTP scheme with a capital letter: one name, and two values. */
        | 'scheme by another name';
      readonly kind: Part['part'];
      readonly id: DefinitionId;
      /** The place within the definition, which is the definition itself where there are none. */
      readonly steps: readonly Step[];
    }
  /** An operation that has the name of one before it. */
  | {
      readonly fault: 'name of another operation';
      readonly id: DefinitionId;
      readonly name: string;
    }
  | {
      readonly fault: 'server default not allowed' | 'server variable not described';
      readonly address: readonly TemplatePart[];
      readonly variable: string;
    };
