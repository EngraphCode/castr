/** Why `types/record.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const RECORD_REASONS: Reasons = {
  leaves: {
    'Written.as': {
      why: 'grammar',
      what: 'a reference as its source wrote it, in the record and never read again',
      grammar: 'a URI reference (RFC 3986), whose fragment may be a JSON Pointer (RFC 6901)',
    },
  },
  asks: ['Written.as'],
};
