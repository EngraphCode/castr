/** The forms data takes outside JSON, and choices of stated values with words of their own. */

import type { Group } from '../kinds.js';

export const FORMS_OF_DATA: Group = {
  unit: 'P8k',
  kinds: {
    'OpenAPI text': {
      'OT-098': { owed: 'the character set assumed for an example held elsewhere: no element' },
      'OT-107': { owed: 'how a `Set-Cookie` value is laid out in an example: no element' },
      'OT-108': {
        owed: 'a media type described through a schema for another form of it: no element',
      },
      'OT-117': { owed: 'the three forms of data, and which one a shape describes: no element' },
      'OT-121': {
        owed: 'a choice of stated values each with words of its own, read as an enumeration: no element',
      },
    },
  },
};
