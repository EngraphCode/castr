/** Why `types/parameter.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const PARAMETER_REASONS: Reasons = {
  leaves: {
    'Parameter.name': { why: 'data', what: 'the name of a parameter' },
  },
  asks: [],
};
