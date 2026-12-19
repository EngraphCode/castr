/**
 * What is said of one path.
 */

import type { Extensions } from './extensions.js';
import type { Method } from './method.js';
import type { Server } from './server.js';
import type { Use } from './use.js';
import type { Words } from './words.js';

/** What a description says of one path: of the path itself, and of each method at it. */
export interface PathItem extends Words {
  readonly servers?: readonly Server[];
  readonly parameters: readonly Use[];
  readonly operations: readonly { readonly method: Method; readonly operation: Use }[];
  readonly extensions: Extensions;
}
