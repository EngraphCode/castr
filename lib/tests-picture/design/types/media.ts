/**
 * Content of one media type.
 */

import type { Encodings } from './encoding.js';
import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Shape } from './shape.js';
import type { Use } from './use.js';

export interface Media {
  /** The whole content, where a shape is given for it. */
  readonly whole?: Shape;
  /** Each value of content that is a sequence of values. */
  readonly each?: Shape;
  readonly encodings?: Encodings;
  readonly examples: ReadonlyMap<string, Use>;
  readonly extensions: Extensions;
}

export type Content = readonly { readonly range: MediaRange; readonly media: Use }[];
