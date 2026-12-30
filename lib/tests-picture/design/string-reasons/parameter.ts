/** Why `types/parameter.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const PARAMETER_REASONS: Reasons = {
  leaves: {
    'Parameter.name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a parameter',
      grammar: HTTP_TOKEN,
      doubt:
        'It is a token only of a header, where case is ignored. Of a query, a path or a cookie any text may stand here',
    },
  },
  asks: ['Parameter.name'],
};
