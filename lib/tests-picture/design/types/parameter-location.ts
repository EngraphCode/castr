/**
 * Where a parameter is carried.
 */

/** Where a parameter is carried. `whole-query` is the query string taken as one value. */
export type ParameterLocation = 'query' | 'whole-query' | 'header' | 'path' | 'cookie';
