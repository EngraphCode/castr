/** Why `types/definition.ts` holds each of its strings. */

import { ANCHOR, type Reasons } from './reason.js';

export const DEFINITION_REASONS: Reasons = {
  leaves: {
    'Resource.dynamicAnchors': {
      why: 'grammar',
      is: 'a single token',
      what: 'the dynamic anchors a resource declares',
      grammar: ANCHOR,
    },
    'Resource.vocabularies': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the identifiers of the vocabularies a resource declares',
      grammar: 'a URI (RFC 3986)',
    },
  },
  asks: ['Resource.dynamicAnchors', 'Resource.vocabularies'],
};
