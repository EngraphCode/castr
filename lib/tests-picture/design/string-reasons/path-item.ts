/** Why `types/path-item.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const PATH_ITEM_REASONS: Reasons = {
  leaves: {
    'PathItem.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
