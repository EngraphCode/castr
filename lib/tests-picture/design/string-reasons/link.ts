/** Why `types/link.ts` holds each of its strings. */

import { ADDRESS, type Reasons } from './reason.js';

export const LINK_REASONS: Reasons = {
  leaves: {
    'Link.description': { why: 'text', what: 'words for a person' },
    'Link.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Link.url': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
  },
  asks: ['Link.url'],
};
