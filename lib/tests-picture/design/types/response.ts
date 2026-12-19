/**
 * A response.
 */

import type { Extensions } from './extensions.js';
import type { Content } from './media.js';
import type { Use } from './use.js';
import type { Words } from './words.js';

export interface Response extends Words {
  readonly headers: ReadonlyMap<string, Use>;
  readonly content: Content;
  readonly follows: ReadonlyMap<string, Use>;
  readonly extensions: Extensions;
}
