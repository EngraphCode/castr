/**
 * Content of one media type.
 */

import type { Constant } from './constant.js';
import type { Encodings } from './encoding.js';
import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Shape } from './shape.js';
import type { Use } from './use.js';

export interface Media {
  /** The whole content, where a shape is given for it. */
  readonly whole?: Shape;
  /**
   * Each value of content that is a sequence of values. Of `text/event-stream` each is an
   * event as it is once parsed.
   */
  readonly each?: Shape;
  readonly encodings?: Encodings;
  /** One example, given without a name. It is never given beside named ones. */
  readonly example?: Constant;
  readonly examples: ReadonlyMap<string, Use>;
  readonly extensions: Extensions;
}

export type Content = readonly { readonly range: MediaRange; readonly media: Use }[];
