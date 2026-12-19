/**
 * A response.
 */

import type { Extensions } from './extensions.js';
import type { Content } from './media.js';
import type { UsesByName } from './use.js';
import type { Words } from './words.js';

export interface Response extends Words {
  readonly headers: UsesByName<'header'>;
  readonly content: Content;
  readonly follows: UsesByName<'follow'>;
  readonly extensions: Extensions;
}
