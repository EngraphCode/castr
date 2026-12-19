/**
 * The kinds of thing a model defines.
 */

/** The kinds of part a description can state once and use twice. */
export type PartKind =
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

/** A shape, or one of the kinds of part. */
export type Kind = 'shape' | PartKind;
