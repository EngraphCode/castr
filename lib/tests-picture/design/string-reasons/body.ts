/** Why `types/body.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const BODY_REASONS: Reasons = {
  leaves: {
    'Body.description': { why: 'text', what: 'words for a person' },
    'Body.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
