/** Why `types/encoding.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const ENCODING_REASONS: Reasons = {
  leaves: {
    'Encoding.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Encoding.headers': {
      why: 'grammar',
      is: 'a single token',
      what: 'the headers of one part of a body, by name',
      grammar: HTTP_TOKEN,
    },
    'Encodings[name].names': {
      why: 'data',
      what: 'the names of the properties encodings are given for',
    },
  },
  asks: ['Encoding.headers'],
};
