/**
 * A tag.
 */

import type { EdgeTo } from './edge.js';
import type { Extensions } from './extensions.js';
import type { Link } from './link.js';
import type { Words } from './words.js';

export interface Tag extends Words {
  readonly name: string;
  readonly more?: Link;
  readonly parent?: EdgeTo<'tag'>;
  readonly kind?: string;
  readonly extensions: Extensions;
}
