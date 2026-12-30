/** Why `types/content-encoding.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const STRING_CONTENT_REASONS: Reasons = {
  leaves: {
    'ContentEncoding[other].token': {
      why: 'grammar',
      is: 'a single token',
      what: 'an encoding of content that neither text names, by its name',
      grammar: 'a token of MIME (RFC 2045, section 5.1): one piece, with no parts',
    },
  },
  asks: ['ContentEncoding[other].token'],
};
