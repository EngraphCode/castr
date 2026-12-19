/** Why `types/address.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const ADDRESS_REASONS: Reasons = {
  leaves: {
    'TemplatePart[text].text': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'the text of an address between its variables',
      grammar: 'a piece of a path, or of a server URL (RFC 3986)',
      doubt:
        'It has parts of its own, for `/` divides it and `%` escapes a character. The model says neither',
    },
    'TemplatePart[variable].name': { why: 'data', what: 'the name of a variable in an address' },
  },
  asks: ['TemplatePart[text].text'],
};
