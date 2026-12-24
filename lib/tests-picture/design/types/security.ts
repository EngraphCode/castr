/**
 * What lets a caller in.
 */

import type { EdgeTo } from './edge.js';

/** One way to be let in, with what it asks: scopes, or roles, by name. */
type Requirement = readonly {
  readonly scheme: EdgeTo<'scheme'>;
  readonly asks: readonly string[];
}[];

/**
 * What lets a caller in: any one of these requirements, each of which needs all its
 * schemes. An empty requirement lets a caller in with nothing; no requirements at all
 * says nothing is needed.
 */
export type Security = readonly Requirement[];
