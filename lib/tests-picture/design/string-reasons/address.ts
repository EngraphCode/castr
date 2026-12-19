/** Why `types/address.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const ADDRESS_REASONS: Reasons = {
  leaves: {
    'TemplatePart[text].text': {
      why: 'data',
      what: 'the text of an address between its variables',
    },
    'TemplatePart[variable].name': { why: 'data', what: 'the name of a variable in an address' },
  },
  asks: [],
};
