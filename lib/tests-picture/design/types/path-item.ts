/**
 * What is said of one path.
 */

import type { EdgeTo } from './edge.js';
import type { Extensions } from './extensions.js';
import type { Method } from './method.js';
import type { Server } from './server.js';
import type { Use } from './use.js';
import type { Words } from './words.js';

/** What a description says of one path: of the path itself, and of each method at it. */
export interface PathItem extends Words {
  /**
   * Another item that this one takes in, where it says something of its own beside that. A path
   * that says nothing of its own uses the other item itself. What a field means that both give,
   * no format defines.
   */
  readonly from?: EdgeTo<'path-item'>;
  readonly servers?: readonly Server[];
  readonly parameters: readonly Use<'parameter'>[];
  readonly operations: readonly { readonly method: Method; readonly operation: Use<'operation'> }[];
  readonly extensions: Extensions;
}
