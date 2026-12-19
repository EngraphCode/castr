/** Why `types/definition.ts` holds each of its strings. */

import { ANCHOR, type Reasons } from './reason.js';

export const DEFINITION_REASONS: Reasons = {
  leaves: {
    'Definition.aliases': {
      why: 'grammar',
      what: 'the names a source gave a definition: a key, an anchor, an identifier',
      grammar: 'an anchor (JSON Schema core 8.2.2) and a URI (RFC 3986) are among them',
    },
    'Resource.dynamicAnchors': {
      why: 'grammar',
      what: 'the dynamic anchors a resource declares',
      grammar: ANCHOR,
    },
  },
  asks: ['Definition.aliases', 'Resource.dynamicAnchors'],
};
