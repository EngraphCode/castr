/** Parts of a description that need a place of their own to be told apart. */

import type { Group } from '../kinds.js';

export const PLACES_AND_ABSENCES: Group = {
  unit: 'P8n',
  kinds: {
    OpenAPI: {
      'path-item.$ref': {
        held: ['Use.edge', 'PathItem.from'],
      },
      'media-type.itemSchema': {
        held: ['Media.each', 'Step[each]'],
      },
      'encoding.headers': {
        held: ['Encoding.headers', 'Step[encoding]'],
      },
    },
  },
};
