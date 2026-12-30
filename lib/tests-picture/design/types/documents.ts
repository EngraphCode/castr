/**
 * The documents a description is made of.
 *
 * Each is a resource, and what it defines is under its resource, so two documents may each
 * define a thing of one name. Here is what no resource and no definition says: which document
 * the description begins in, where each was got, and what one that is not the entry says of an
 * API.
 */

import type { Api } from './api.js';
import type { AtLeastOne } from './at-least-one.js';
import type { ResourceId } from './identity.js';

/** One document of a description. */
interface SourceDocument {
  /** What identifies it: a reference to it names this, and one from it is completed from this. */
  readonly is: ResourceId;
  /**
   * The address it was got at, where that is known. It locates and does not identify: the
   * relative address of a server is completed from this and never from `is`, which may be
   * another address.
   */
  readonly from?: string;
}

/** A document that is not the entry. */
interface OtherDocument extends SourceDocument {
  /**
   * What it says of an API as a whole, where it says any. It is no part of the API described:
   * its paths add no address, and are there to be referred to.
   */
  readonly says?: Api;
}

/** One document whose address is not known is not here, for it says nothing of itself. */
export type Documents =
  | { readonly made: 'of one'; readonly entry: SourceDocument & { readonly from: string } }
  | {
      readonly made: 'of several';
      /** Where the description begins: the paths of this one alone are addresses of the API. */
      readonly entry: SourceDocument;
      readonly others: AtLeastOne<OtherDocument>;
    };
