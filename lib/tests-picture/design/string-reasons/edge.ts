/** Why `types/edge.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const EDGE_REASONS: Reasons = {
  leaves: {
    'Edge.target.name': { why: 'data', what: 'what a source calls a thing it does not declare' },
  },
  asks: [],
};
