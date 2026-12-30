/** Why `types/edge.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const EDGE_REASONS: Reasons = {
  leaves: {
    'Called[name].name': {
      why: 'data',
      what: 'the name a source gives a thing it does not declare',
    },
    'Called[reference].reference': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the reference a source makes to a thing it does not hold',
      grammar: 'a URI reference (RFC 3986)',
    },
  },
  asks: ['Called[reference].reference'],
};
