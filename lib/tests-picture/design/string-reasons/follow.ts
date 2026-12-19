/** Why `types/follow.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const FOLLOW_REASONS: Reasons = {
  leaves: {
    'Follow.description': { why: 'text', what: 'words for a person' },
    'Follow.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Follow.parameters.name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a parameter a link passes a value to',
      grammar: HTTP_TOKEN,
      doubt:
        'It is a token only of a header, where case is ignored. Of a query, a path or a cookie any text may stand here',
    },
  },
  asks: ['Follow.parameters.name'],
};
