/** Descriptions of several documents, what the text leaves undefined, and data that is not one JSON value. */

import type { Group } from '../kinds.js';

export const DOCUMENTS_AND_DATA: Group = {
  unit: 'P8j',
  kinds: {
    'OpenAPI text': {
      'OT-003': { owed: 'that the text leaves a construct undefined: no element says so' },
      'OT-014': { owed: 'a description of several documents, one the entry: no element' },
      'OT-017': {
        owed: 'an address that identifies and an address that locates, told apart: no element',
      },
      'OT-034': { owed: 'what a path parameter’s value may not hold: no element' },
      'OT-076': { owed: 'server-sent events described as the parsed event: no element' },
      'OT-082': {
        owed: 'a length that counts octets on binary content: lengths count code points',
      },
    },
  },
};
