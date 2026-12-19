/** Why `Piece`, in `types/shape.ts`, holds each of its strings. */

import type { Reasons } from './reason.js';

export const TEMPLATE_REASONS: Reasons = {
  leaves: {
    'Piece[text].text': { why: 'data', what: 'characters a string must hold as they stand' },
  },
  asks: [],
};
