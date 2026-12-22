/**
 * From a response to an operation that may follow it.
 */

import type { EdgeTo } from './edge.js';
import type { Extensions } from './extensions.js';
import type { ParameterLocation } from './parameter-location.js';
import type { Passed } from './runtime.js';
import type { Server } from './server.js';

/** From a response to an operation that may follow it. */
export interface Follow {
  /** The operation, which a description may name or point at. */
  readonly operation: EdgeTo<'operation'>;
  readonly parameters: readonly {
    readonly name: string;
    /**
     * Where the parameter is carried. Absent where the source gives its name alone: it is then
     * the operation's one parameter of that name, and a name that two of them have does not say
     * which is meant.
     */
    readonly location?: ParameterLocation;
    readonly value: Passed;
  }[];
  readonly body?: Passed;
  readonly description?: string;
  readonly server?: Server;
  readonly extensions: Extensions;
}
