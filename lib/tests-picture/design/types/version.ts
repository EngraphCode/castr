/**
 * The version of OpenAPI that a document says it is in.
 */

/**
 * Its three numbers, and the label after them where it has one, as `3.0.0-rc2` has. OpenAPI
 * 3.1 and 3.2 have their field `openapi` be this in their own schemas.
 */
export interface Version {
  readonly major: bigint;
  readonly minor: bigint;
  readonly patch: bigint;
  /** Never empty. */
  readonly label?: string;
}
