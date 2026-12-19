/**
 * Which responses a description speaks of.
 */

/** Which responses a description speaks of: one status, a hundred of them, or all the rest. */
export type Status =
  | { readonly status: 'code'; readonly code: number }
  | { readonly status: 'class'; readonly hundreds: 1 | 2 | 3 | 4 | 5 }
  | { readonly status: 'rest' };
