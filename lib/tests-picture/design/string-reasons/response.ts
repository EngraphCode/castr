/** Why `types/response.ts` holds each of its strings. */

import { COMPONENT_NAME, HTTP_TOKEN, type Reasons } from './reason.js';

export const RESPONSE_REASONS: Reasons = {
  leaves: {
    'Response.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Response.follows': {
      why: 'grammar',
      is: 'a single token',
      what: 'the names of links',
      grammar: COMPONENT_NAME,
    },
    'Response.headers': {
      why: 'grammar',
      is: 'a single token',
      what: 'the headers of a response, by name',
      grammar: HTTP_TOKEN,
    },
  },
  asks: ['Response.follows', 'Response.headers'],
};
