/**
 * The grammar in which the official tests say which releases of JSON Schema a case is for: terms
 * apart by commas, each a release alone (that one and later), after `<=` (that one and earlier)
 * or after `=` (that one only). The suite's own README gives the order they are read in.
 */

import { Cursor } from '../slice/grammar/cursor.js';

/** Whether a case that says this is for a release. A case that says nothing is for every one. */
export function isFor(release: bigint, compatibility: string | undefined): boolean {
  if (compatibility === undefined) {
    return true;
  }
  const cursor = new Cursor(compatibility);
  let applies: boolean;
  do {
    const earlier = cursor.take('<') !== undefined;
    const exactly = cursor.take('=') !== undefined && !earlier;
    const { count, value } = cursor.digits();
    if (count === 0) {
      throw new Error(`${compatibility} does not say which releases it is for`);
    }
    if (exactly) {
      applies = release === value;
    } else {
      applies = earlier ? release <= value : release >= value;
    }
    if (release <= value) {
      return applies;
    }
  } while (cursor.take(',') !== undefined);
  if (!cursor.ended) {
    throw new Error(`${compatibility} does not say which releases it is for`);
  }
  return applies;
}
