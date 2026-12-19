/** Why `types/part.ts` holds each of its strings. */

import { COMPONENT_NAME, type Reasons } from './reason.js';

export const PART_REASONS: Reasons = {
  leaves: {
    'PartDefinition.aliases': {
      why: 'grammar',
      is: 'a single token',
      what: 'the names a source gave a part: a key under which it is filed',
      grammar: COMPONENT_NAME,
      doubt: 'The name of a tag may be any text',
    },
  },
  asks: ['PartDefinition.aliases'],
};
