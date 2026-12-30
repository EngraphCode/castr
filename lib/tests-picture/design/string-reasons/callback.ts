/** Why `types/callback.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const CALLBACK_REASONS: Reasons = {
  leaves: {
    'Callback.calls.to': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'the text between the readings in the address of a callback',
      grammar: 'a piece of a URL (RFC 3986)',
      doubt:
        'It has parts of its own, for `/` divides it and `%` escapes a character. The model says neither',
    },
    'Callback.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: ['Callback.calls.to'],
};
