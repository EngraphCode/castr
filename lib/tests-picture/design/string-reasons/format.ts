/** Why `types/format.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const FORMAT_REASONS: Reasons = {
  leaves: {
    'StringFormat[jwt].algorithm': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of an algorithm, compared whole with the one a token names',
      grammar: 'an `alg` value (RFC 7515, section 4.1.1)',
      doubt: 'The names are registered (RFC 7518), so those known could be a closed list',
    },
    'StringFormat[mac].delimiter': { why: 'data', what: 'the text between the pairs of digits' },
  },
  asks: ['StringFormat[jwt].algorithm'],
};
