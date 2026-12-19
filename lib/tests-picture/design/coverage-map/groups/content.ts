/** What the text of a string holds, once it is decoded. */

import type { Group } from '../kinds.js';

export const CONTENT: Group = {
  unit: 'P8d',
  kinds: {
    'Draft 2020-12 keyword': {
      contentEncoding: { owed: 'no element' },
      contentMediaType: { owed: 'no element' },
      contentSchema: { owed: 'no element' },
    },
    'Draft-07 keyword': {
      contentEncoding: { owed: 'no element' },
      contentMediaType: { owed: 'no element' },
    },
    'JSON Schema text': {
      'JT-094': { owed: 'the content keywords: no element' },
      'JT-096': { owed: 'the content keywords: no element' },
      'JT-114': { owed: 'the content keywords: no element' },
      'JT-130': { owed: 'the content keywords: no element' },
      'JT-132': { owed: 'the content keywords: no element' },
    },
  },
};
