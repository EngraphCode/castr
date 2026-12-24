/** Why `ByKey`, in `types/shape.ts`, holds each of its strings. */

import type { Reasons } from './reason.js';

export const BY_KEY_REASONS: Reasons = {
  leaves: {
    'ByKey.key': { why: 'data', what: 'the key of an object that decides a choice' },
  },
  asks: [],
};
