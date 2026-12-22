/** Why `types/operation.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const OPERATION_REASONS: Reasons = {
  leaves: {
    'Operation.callbacks': { why: 'data', what: 'the names of callbacks' },
    'Operation.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Operation.name': { why: 'data', what: 'the name a description gives an operation' },
    'Operation.responsesExtensions': { why: 'data', what: 'the names of fields no format defines' },
  },
  asks: [],
};
