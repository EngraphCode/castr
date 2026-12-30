/** What the text of a string holds, once it is decoded. */

import type { Group } from '../kinds.js';

const ENCODING = { held: ['StringContent.written', 'ContentEncoding'] } as const;
const MEDIA = { held: ['StringContent.media', 'ContentMedia.type'] } as const;
const SAID = { held: ['WithContent.content'] } as const;

export const CONTENT: Group = {
  unit: 'P8d',
  kinds: {
    'Draft 2020-12 keyword': {
      contentEncoding: ENCODING,
      contentMediaType: MEDIA,
      contentSchema: { held: ['ContentMedia.shape'] },
    },
    'Draft-07 keyword': {
      contentEncoding: ENCODING,
      contentMediaType: MEDIA,
    },
    'JSON Schema text': {
      'JT-094': SAID,
      'JT-096': { held: ['StringContent', 'ContentMedia.type', 'ContentMedia.shape'] },
      // Draft-07 lets a tool check them too. Castr never does, so they are said in both.
      'JT-114': SAID,
      'JT-130': SAID,
      // A `contentSchema` there is a keyword nothing defines.
      'JT-132': { held: ['ContentMedia.type', 'Said.extensions'] },
    },
  },
};
