/** Why `types/format.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const FORMAT_REASONS: Reasons = {
  leaves: {
    'StringFormat[jwt].algorithm': {
      why: 'data',
      what: 'the name of an algorithm, compared whole with the one a token names',
    },
    'StringFormat[mac].delimiter': { why: 'data', what: 'the text between the pairs of digits' },
  },
  asks: [],
};
