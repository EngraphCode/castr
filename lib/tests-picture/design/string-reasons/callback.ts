/** Why `types/callback.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const CALLBACK_REASONS: Reasons = {
  leaves: {
    'Callback.calls.to': {
      why: 'data',
      what: 'the text between the readings in a callback’s address',
    },
    'Callback.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
