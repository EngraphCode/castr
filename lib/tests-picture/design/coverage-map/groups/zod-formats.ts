/** Zod's formats, all of them owed under one entry until each is placed. */

import type { Coverage } from '../kinds.js';

/**
 * Every one of Zod's string, number and bigint formats. The prototype's `Format` is a
 * name from a small sample; a Zod format carries parameters, and for a string the
 * pattern Zod tests, so none is held by its name alone.
 */
export const ZOD_FORMAT: Coverage = {
  owed: 'a format carries parameters and a pattern, not a name alone',
};
