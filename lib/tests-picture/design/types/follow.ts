/**
 * From a response to an operation that may follow it.
 */

import type { Edge } from './edge.js';
import type { Extensions } from './extensions.js';
import type { ParameterLocation } from './parameter-location.js';
import type { Passed } from './runtime.js';
import type { Server } from './server.js';

/** From a response to an operation that may follow it. */
export interface Follow {
  /** The operation, which a description may name or point at. */
  readonly operation: Edge;
  readonly parameters: readonly {
    readonly name: string;
    readonly location?: ParameterLocation;
    readonly value: Passed;
  }[];
  readonly body?: Passed;
  readonly description?: string;
  readonly server?: Server;
  readonly extensions: Extensions;
}
