/** Why `types/identity.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const IDENTITY_REASONS: Reasons = {
  leaves: {
    'ResourceId.resource': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the identifier of a resource',
      grammar: 'a URI (RFC 3986)',
      doubt:
        'The reader writes a name of its own here, which is no URI, for a document whose address is not known',
    },
  },
  asks: ['ResourceId.resource'],
};
