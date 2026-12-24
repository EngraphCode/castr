/** Why `ObjectPart`, in `types/shape.ts`, holds each of its strings. */

import type { Reasons } from './reason.js';

export const OBJECT_REASONS: Reasons = {
  leaves: {
    'ObjectPart.fields': { why: 'data', what: 'the names of an object’s fields' },
    'ObjectPart.required': { why: 'data', what: 'the names of keys that must be present' },
  },
  asks: [],
};
