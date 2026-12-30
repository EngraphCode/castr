/** Why `part-fault.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const PART_FAULT_REASONS: Reasons = {
  leaves: {
    'PartFault[name of another operation].name': {
      why: 'data',
      what: 'the name that two operations have',
    },
    'PartFault.variable': { why: 'data', what: 'the name of a server’s variable' },
  },
  asks: [],
};
