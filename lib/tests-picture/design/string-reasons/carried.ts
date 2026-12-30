/** Why `types/carried.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const CARRIED_REASONS: Reasons = {
  leaves: {
    'Carrier.description': { why: 'text', what: 'words for a person' },
    'Carrier.examples': { why: 'data', what: 'the names of examples' },
    'Carrier.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
