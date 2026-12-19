/** Why `types/follow.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const FOLLOW_REASONS: Reasons = {
  leaves: {
    'Follow.description': { why: 'text', what: 'words for a person' },
    'Follow.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Follow.parameters.name': {
      why: 'data',
      what: 'the name of a parameter a link passes a value to',
    },
  },
  asks: [],
};
