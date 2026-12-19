/**
 * What a shape says of each kind of value: the join of the parts the kinds have.
 */

import type { ArrayPart } from './array.js';
import type { NumberPart } from './number.js';
import type { ObjectPart } from './object.js';
import type { StringPart } from './string.js';

/**
 * What a shape says of each kind of value. A kind that is absent is refused; `any` is
 * accepted with nothing said of it. An object part exists only where the source said
 * something of objects, and that is what Castr's profile reads.
 */
export interface ByKind {
  readonly null?: 'any';
  readonly boolean?: 'any';
  readonly number?: 'any' | NumberPart;
  readonly string?: 'any' | StringPart;
  readonly array?: 'any' | ArrayPart;
  readonly object?: 'any' | ObjectPart;
}
