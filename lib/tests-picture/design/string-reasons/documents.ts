/** Why `types/documents.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const DOCUMENTS_REASONS: Reasons = {
  leaves: {
    'Documents.entry.from': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the address a document was got at',
      grammar: 'a URI (RFC 3986), which the relative address of a server is completed from',
      doubt:
        'It is where a document was got, and not what identifies it. Whoever completes the relative address of a server from it has to read its parts',
    },
    'SourceDocument.from': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the address a document was got at',
      grammar: 'a URI (RFC 3986), which the relative address of a server is completed from',
      doubt:
        'It is where a document was got, and not what identifies it. Whoever completes the relative address of a server from it has to read its parts',
    },
  },
  asks: ['Documents.entry.from', 'SourceDocument.from'],
};
