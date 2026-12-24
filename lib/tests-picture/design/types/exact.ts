/**
 * A number, held exactly.
 */

/**
 * A number held exactly: `coefficient × 10^exponent`. One number has one form: the
 * coefficient does not end in 0, and zero is coefficient 0 with exponent 0.
 */
export interface Exact {
  readonly coefficient: bigint;
  readonly exponent: bigint;
}
