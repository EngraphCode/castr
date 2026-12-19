/** Why `types/response.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const RESPONSE_REASONS: Reasons = {
  leaves: {
    'Response.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Response.follows': { why: 'data', what: 'the names of links' },
    'Response.headers': {
      why: 'grammar',
      what: 'the headers of a response, by name',
      grammar: HTTP_TOKEN,
    },
  },
  asks: ['Response.headers'],
};
