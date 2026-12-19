/** Why `types/definition.ts` holds each of its strings. */

import { ANCHOR, type Reasons } from './reason.js';

export const DEFINITION_REASONS: Reasons = {
  leaves: {
    'Definition.aliases': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the names a source gave a definition: a key, an anchor, an identifier',
      grammar: 'an anchor (JSON Schema core 8.2.2) and a URI (RFC 3986) are among them',
      doubt:
        'Three kinds in one list: a key is data, an anchor is a token and an identifier is a URI. Nothing says which each is',
    },
    'Resource.dynamicAnchors': {
      why: 'grammar',
      is: 'a single token',
      what: 'the dynamic anchors a resource declares',
      grammar: ANCHOR,
    },
  },
  asks: ['Definition.aliases', 'Resource.dynamicAnchors'],
};
