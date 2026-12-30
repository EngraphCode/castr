/** Why `types/pattern.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const PATTERN_REASONS: Reasons = {
  leaves: {
    'Pattern.source': {
      why: 'grammar',
      is: 'a regular expression',
      what: 'a regular expression',
      grammar: 'ECMA-262 regular expressions, in the dialect the pattern names',
    },
  },
  asks: ['Pattern.source'],
};
