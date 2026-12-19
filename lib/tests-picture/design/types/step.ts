/**
 * The steps that lead to a place in the model.
 */

import type { TemplatePart } from './address.js';
import type { MediaRange } from './media-range.js';
import type { Method } from './method.js';
import type { ParameterLocation } from './parameter-location.js';
import type { Status } from './status.js';

/** The kinds of part a description can state once and use twice. */
type PartKind =
  | 'path-item'
  | 'operation'
  | 'parameter'
  | 'header'
  | 'body'
  | 'media'
  | 'response'
  | 'example'
  | 'follow'
  | 'callback'
  | 'scheme'
  | 'tag';

/** Where a definition is, in the model's own terms. */
export type Step =
  | { readonly step: 'named'; readonly name: string }
  | { readonly step: 'field'; readonly name: string }
  | { readonly step: 'position'; readonly index: number }
  | { readonly step: 'after' }
  /** The test of the items that are counted. */
  | { readonly step: 'contains' }
  | { readonly step: 'rest' }
  /** The test of the name of each key. */
  | { readonly step: 'names' }
  /** The value of each key one pattern matches, by its place among an object's patterns. */
  | { readonly step: 'pattern'; readonly index: number }
  /** The test of each key, where the one at that place matches keys by a shape. */
  | { readonly step: 'pattern-keys'; readonly index: number }
  | { readonly step: 'branch'; readonly index: number }
  | { readonly step: 'test' }
  | { readonly step: 'then' }
  | { readonly step: 'otherwise' }
  | { readonly step: 'negated' }
  /** What a rule for what is left over is over: the shape that accounts for the rest. */
  | { readonly step: 'over' }
  /** The value of each key that shape does not account for. */
  | { readonly step: 'keys' }
  /** Each item that shape does not account for. */
  | { readonly step: 'items' }
  /** What a string holds, read as a value. */
  | { readonly step: 'content' }
  /** Inside data its source does not read as a schema, by the keys and indexes that lead there. */
  | { readonly step: 'data'; readonly path: readonly (string | number)[] }
  /** A part of a description filed under a name, among the parts of its kind. */
  | { readonly step: 'part'; readonly kind: PartKind; readonly name: string }
  | { readonly step: 'path'; readonly path: readonly TemplatePart[] }
  | { readonly step: 'webhook'; readonly name: string }
  | { readonly step: 'method'; readonly method: Method }
  | { readonly step: 'parameter'; readonly name: string; readonly location: ParameterLocation }
  | { readonly step: 'body' }
  | { readonly step: 'response'; readonly on: Status }
  | { readonly step: 'media'; readonly range: MediaRange }
  /** Each value of content that is a sequence of them. The whole content is at the media itself. */
  | { readonly step: 'each' }
  /**
   * Among the encodings of content, or of one part of it. A `field`, a `position` or `after`
   * follows, and says which.
   */
  | { readonly step: 'encoding' }
  | { readonly step: 'header'; readonly name: string }
  | { readonly step: 'example'; readonly name: string }
  | { readonly step: 'follow'; readonly name: string }
  | { readonly step: 'callback'; readonly name: string }
  /** One of the requests a callback describes, counted from 0. */
  | { readonly step: 'call'; readonly index: number };
