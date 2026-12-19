/** Why `types/media-range.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const MEDIA_RANGE_REASONS: Reasons = {
  leaves: {
    'MediaRange.parameters': {
      why: 'grammar',
      is: 'a single token',
      what: 'the parameters of a media type, by name',
      grammar: HTTP_TOKEN,
      doubt: 'Only the name of each is a token. The value is any text, and is data',
    },
    'MediaRange.subtype': {
      why: 'grammar',
      is: 'a single token',
      what: 'the subtype of a media type, or `*`',
      grammar: HTTP_TOKEN,
    },
    'MediaRange.type': {
      why: 'grammar',
      is: 'a single token',
      what: 'the type of a media type, or `*`',
      grammar: HTTP_TOKEN,
    },
  },
  asks: ['MediaRange.parameters', 'MediaRange.subtype', 'MediaRange.type'],
};
