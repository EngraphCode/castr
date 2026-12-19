/**
 * A named format.
 */

/** A named format, and whether its source asserts it or only says it. */
export interface Format {
  readonly name: 'int32' | 'int64' | 'email' | 'uuid' | 'uri' | 'date-time' | 'date';
  readonly asserted: boolean;
}
