/** Why `types/method.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const METHOD_REASONS: Reasons = {
  leaves: {
    'Method[other].token': {
      why: 'grammar',
      is: 'a single token',
      what: 'an HTTP method the formats do not name, as it is sent',
      grammar: HTTP_TOKEN,
    },
  },
  asks: ['Method[other].token'],
};
