/** Why `types/identity.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const IDENTITY_REASONS: Reasons = {
  leaves: {
    'ResourceId[identified].as': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the identifier of a resource',
      grammar: 'a URI (RFC 3986)',
    },
  },
  asks: ['ResourceId[identified].as'],
};
