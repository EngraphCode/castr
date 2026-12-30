/** Why `types/version.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const VERSION_REASONS: Reasons = {
  leaves: {
    'Version.label': {
      why: 'data',
      what: 'what a version has after its numbers, which its publisher chose',
    },
  },
  asks: [],
};
