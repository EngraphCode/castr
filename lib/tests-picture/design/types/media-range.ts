/**
 * A media type, or a range of them.
 */

/** A media type or a range of them, its parts apart. A `*` is a part left open. */
export interface MediaRange {
  readonly type: string;
  readonly subtype: string;
  readonly parameters: ReadonlyMap<string, string>;
}
