/** Why `types/example.ts` holds each of its strings. */

import { ADDRESS, type Reasons } from './reason.js';

export const EXAMPLE_REASONS: Reasons = {
  leaves: {
    'Example.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Example.value[data and serialised].text': {
      why: 'data',
      what: 'a value as its media type writes it',
    },
    'Example.value[serialised].text': { why: 'data', what: 'a value as its media type writes it' },
    'Example.value[data and elsewhere].url': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
    'Example.value[elsewhere].url': {
      why: 'grammar',
      is: 'an address to follow',
      what: 'an address',
      grammar: ADDRESS,
    },
  },
  asks: ['Example.value[data and elsewhere].url', 'Example.value[elsewhere].url'],
};
