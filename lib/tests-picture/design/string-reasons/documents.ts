/** Why `types/documents.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const DOCUMENTS_REASONS: Reasons = {
  leaves: {
    'Documents.entry.from': {
      why: 'grammar',
      what: 'the address a document was got at',
      grammar: 'a URI (RFC 3986), which the relative address of a server is completed from',
    },
    'SourceDocument.from': {
      why: 'grammar',
      what: 'the address a document was got at',
      grammar: 'a URI (RFC 3986), which the relative address of a server is completed from',
    },
  },
  asks: ['Documents.entry.from', 'SourceDocument.from'],
};
