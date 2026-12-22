/**
 * Content of one media type.
 */

import type { Constant } from './constant.js';
import type { Encodings } from './encoding.js';
import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Shape } from './shape.js';
import type { Use, UsesByName } from './use.js';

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
  readonly examples: UsesByName<'example'>;
  readonly extensions: Extensions;
}

/** One entry of a content. A writer keys it by the text its media type prints as. */
export interface ContentEntry {
  readonly range: MediaRange;
  readonly media: Use<'media'>;
}

export type Content = readonly ContentEntry[];
