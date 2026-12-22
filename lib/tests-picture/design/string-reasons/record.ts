/** Why `types/record.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const RECORD_REASONS: Reasons = {
  leaves: {
    'Ignored.name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a header, a field or a keyword its format has a reader ignore, as its source wrote it',
      grammar: HTTP_TOKEN,
      doubt:
        'It is a token only of a header. The name of a field or of a keyword is a key, and any text may stand there',
    },
    'Spelling.as': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'a reference as its source wrote it, in the record and never read again',
      grammar: 'a URI reference (RFC 3986), whose fragment may be a JSON Pointer (RFC 6901)',
    },
  },
  asks: ['Ignored.name', 'Spelling.as'],
};
