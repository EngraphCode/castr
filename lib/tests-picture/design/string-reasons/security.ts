/** Why `types/security.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const SECURITY_REASONS: Reasons = {
  leaves: {
    'Requirement.asks': { why: 'data', what: 'the names of scopes or roles a requirement asks' },
  },
  asks: [],
};
