/** Why `types/edge.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const EDGE_REASONS: Reasons = {
  leaves: {
    'Edge.target.name': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'what a source calls a thing it does not declare',
      grammar: 'a URI (RFC 3986) where its source refers to the thing by one',
      doubt:
        'It is a bare name as well, such as that of a tag, which is data. Nothing says which it is',
    },
  },
  asks: ['Edge.target.name'],
};
