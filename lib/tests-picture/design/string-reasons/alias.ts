/** Why `types/alias.ts` holds each of its strings. */

import { ANCHOR, COMPONENT_NAME, type Reasons } from './reason.js';

export const ALIAS_REASONS: Reasons = {
  leaves: {
    'Alias[component].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name a document files a thing under',
      grammar: COMPONENT_NAME,
    },
    'Alias[anchor].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'a name within a resource',
      grammar: ANCHOR,
    },
    'Alias[identifier].uri': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'an identifier of a definition, beside the place it is at',
      grammar: 'a URI (RFC 3986)',
    },
  },
  asks: ['Alias[component].name', 'Alias[anchor].name', 'Alias[identifier].uri'],
};
