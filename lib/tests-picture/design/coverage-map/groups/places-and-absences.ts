/** Parts whose places the model cannot tell apart, or that have no place in it. */

import type { Group } from '../kinds.js';

export const PLACES_AND_ABSENCES: Group = {
  unit: 'P8n',
  kinds: {
    OpenAPI: {
      'path-item.$ref': {
        held: ['Use.edge', 'Use.instead'],
        owed: 'held alone or with words beside it; parameters or any other field beside it have no place',
      },
      'media-type.itemSchema': {
        held: ['Media.each'],
        owed: 'its shape and the one of `schema` beside it have one identity: no step tells them apart',
      },
      'encoding.headers': {
        held: ['Encoding.headers'],
        owed: 'two encodings of one body that each have a header of one name give both one identity: no step says which encoding',
      },
    },
  },
};
