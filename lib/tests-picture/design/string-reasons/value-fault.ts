/** Why `value-fault.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const VALUE_FAULT_REASONS: Reasons = {
  leaves: {
    'ValueFault[count of no format].name': { why: 'data', what: 'the name of the format' },
    'ValueFault[field only added].name': { why: 'data', what: 'the name of the field' },
  },
  asks: [],
};
