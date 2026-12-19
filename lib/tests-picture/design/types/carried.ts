/**
 * What carries a value across a boundary.
 */

import type { Constant } from './constant.js';
import type { Extensions } from './extensions.js';
import type { MediaRange } from './media-range.js';
import type { Shape } from './shape.js';
import type { Styled } from './styled.js';
import type { Use } from './use.js';

/** What carries a parameter's or a header's value: a shape and a style, or one media type. */
export type Carried =
  | { readonly by: 'shape'; readonly shape: Shape; readonly styled: Styled }
  | { readonly by: 'media'; readonly range: MediaRange; readonly media: Use };

export interface Carrier {
  readonly description?: string;
  readonly required: boolean;
  readonly deprecated: boolean;
  readonly carried: Carried;
  /** One example, given without a name. It is never given beside named ones. */
  readonly example?: Constant;
  readonly examples: ReadonlyMap<string, Use>;
  readonly extensions: Extensions;
}
