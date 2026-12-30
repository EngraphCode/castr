/**
 * A parameter.
 */

import type { Carrier } from './carried.js';
import type { ParameterLocation } from './parameter-location.js';

export interface Parameter extends Carrier {
  readonly name: string;
  readonly location: ParameterLocation;
  /** A client may send it empty in place of leaving it out. */
  readonly mayBeEmpty: boolean;
}
