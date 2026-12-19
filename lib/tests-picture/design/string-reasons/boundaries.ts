/** Why `types/boundaries.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const BOUNDARIES_REASONS: Reasons = {
  leaves: {
    'Boundaries.record.version': {
      why: 'grammar',
      is: 'none of the four',
      what: 'the version of its format a source says it is in',
      grammar: 'what the OpenAPI Object’s `openapi` field may be, in the publisher’s schema',
      doubt:
        'It has parts, its numbers and a label. It is compared whole and is beside the meaning',
    },
  },
  asks: ['Boundaries.record.version'],
};
