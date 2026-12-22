/**
 * The body of a request.
 */

import type { Extensions } from './extensions.js';
import type { Content } from './media.js';

export interface Body {
  readonly description?: string;
  readonly required: boolean;
  readonly content: Content;
  readonly extensions: Extensions;
}
