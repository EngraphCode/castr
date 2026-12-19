/** Why `types/example.ts` holds each of its strings. */

import { ADDRESS, type Reasons } from './reason.js';

export const EXAMPLE_REASONS: Reasons = {
  leaves: {
    'Example.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Example.value.text': { why: 'data', what: 'a value as it is serialised' },
    'Example.value.url': {
      why: 'grammar',
      what: 'an address',
      grammar: ADDRESS,
    },
  },
  asks: ['Example.value.url'],
};
