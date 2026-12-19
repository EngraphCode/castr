/** Why `types/boundaries.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const BOUNDARIES_REASONS: Reasons = {
  leaves: {
    'Boundaries.record.version': {
      why: 'grammar',
      what: 'the version of its format a source says it is in',
      grammar: 'what the OpenAPI Object’s `openapi` field may be, in the publisher’s schema',
    },
  },
  asks: ['Boundaries.record.version'],
};
