/** Why `types/media.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const MEDIA_REASONS: Reasons = {
  leaves: {
    'Media.examples': { why: 'data', what: 'the names of examples' },
    'Media.extensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
