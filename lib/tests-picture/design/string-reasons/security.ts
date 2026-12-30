/** Why `types/security.ts` holds each of its strings. */

import { SCOPE, type Reasons } from './reason.js';

export const SECURITY_REASONS: Reasons = {
  leaves: {
    'Requirement.asks': {
      why: 'grammar',
      is: 'a single token',
      what: 'the names of scopes or roles a requirement asks',
      grammar: SCOPE,
      doubt: 'Of a scheme that is not OAuth it is the name of a role, and any text may stand here',
    },
  },
  asks: ['Requirement.asks'],
};
