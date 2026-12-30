/** Why `types/constant.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const CONSTANT_REASONS: Reasons = {
  leaves: {
    'Constant[object].members': { why: 'data', what: 'the keys of an object a schema states' },
    'Constant[string].value': { why: 'data', what: 'a string a schema states' },
  },
  asks: [],
};
