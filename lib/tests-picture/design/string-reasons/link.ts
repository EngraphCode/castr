/** Why `types/link.ts` holds each of its strings. */

import { ADDRESS, type Reasons } from './reason.js';

export const LINK_REASONS: Reasons = {
  leaves: {
    'Link.description': { why: 'text', what: 'words for a person' },
    'Link.url': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
  },
  asks: ['Link.url'],
};
