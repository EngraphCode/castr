/**
 * An operation.
 */

import type { Edge } from './edge.js';
import type { Extensions } from './extensions.js';
import type { Link } from './link.js';
import type { Security } from './security.js';
import type { Server } from './server.js';
import type { Status } from './status.js';
import type { Use } from './use.js';
import type { Words } from './words.js';

export interface Operation extends Words {
  /** The name a description gives the operation, if it gives one. */
  readonly name?: string;
  readonly tags: readonly Edge[];
  readonly more?: Link;
  readonly parameters: readonly Use[];
  readonly body?: Use;
  /** Absent where the operation states none, which is not to state an empty list of them. */
  readonly responses?: readonly { readonly on: Status; readonly response: Use }[];
  /** Those given among the responses. There are none where the operation states none. */
  readonly responsesExtensions: Extensions;
  readonly callbacks: ReadonlyMap<string, Use>;
  readonly deprecated: boolean;
  /** Absent where the operation says nothing and the API's own applies. */
  readonly security?: Security;
  /** Absent where the operation says nothing and its path's, or the API's, apply. */
  readonly servers?: readonly Server[];
  readonly extensions: Extensions;
}
