/** Why `types/place.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const PLACE_REASONS: Reasons = {
  leaves: {
    'Place.steps': {
      why: 'data',
      what: 'the keys and indexes that lead to a value in its source, each decoded',
    },
  },
  asks: [],
};
