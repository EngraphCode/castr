/**
 * Which responses a description speaks of.
 */

/** The whole numbers from 0 up to a limit, which is not one of them. */
type Below<
  Limit extends number,
  Found extends readonly number[] = [],
> = Found['length'] extends Limit ? Found[number] : Below<Limit, [...Found, Found['length']]>;

/** A status HTTP has a class for, which is every one a description can speak of: 100 to 599. */
export type StatusCode = Exclude<Below<600>, Below<100>>;

/** Which responses a description speaks of: one status, a hundred of them, or all the rest. */
export type Status =
  | { readonly status: 'code'; readonly code: StatusCode }
  | { readonly status: 'class'; readonly hundreds: 1 | 2 | 3 | 4 | 5 }
  | { readonly status: 'rest' };
