/** Keywords nobody defines, with their values. */

import type { Group } from '../kinds.js';

/** One field holds them all, whatever their names. */
const CARRIED = { held: ['Said.extensions'] } as const;

export const UNDEFINED_KEYWORDS: Group = {
  unit: 'P8i',
  kinds: {
    // Its meta-schema says what value each may have, and no vocabulary gives them a meaning.
    // Draft-07 does define `dependencies`, and there it is read as what it means.
    'Draft 2020-12 name outside its vocabularies': {
      dependencies: CARRIED,
      $recursiveAnchor: CARRIED,
      $recursiveRef: CARRIED,
    },
    'OpenAPI text': {
      'OT-114': CARRIED,
    },
  },
};
