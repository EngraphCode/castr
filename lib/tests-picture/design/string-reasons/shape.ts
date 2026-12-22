/** Why `Shape`, in `types/shape.ts`, holds each of its strings. */

import { ANCHOR, type Reasons } from './reason.js';

export const SHAPE_REASONS: Reasons = {
  leaves: {
    'Shape[reference-in-scope].anchor': {
      why: 'grammar',
      is: 'a single token',
      what: 'the dynamic anchor a reference in scope looks for',
      grammar: ANCHOR,
    },
  },
  asks: ['Shape[reference-in-scope].anchor'],
};
