/** Why `types/tag.ts` holds each of its strings. */

import type { Reasons } from './reason.js';

export const TAG_REASONS: Reasons = {
  leaves: {
    'Tag.extensions': { why: 'data', what: 'the names of fields no format defines' },
    'Tag.kind': { why: 'text', what: 'words for a person' },
    'Tag.name': { why: 'data', what: 'the name of a tag' },
  },
  asks: [],
};
