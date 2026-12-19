/** Parts whose places the model cannot tell apart, or whose absence it cannot say. */

import type { Group } from '../kinds.js';

export const PLACES_AND_ABSENCES: Group = {
  unit: 'P8n',
  kinds: {
    OpenAPI: {
      'openapi.paths': {
        held: ['Api.paths'],
        owed: 'a description with no paths at all reads as one whose paths are empty',
      },
      'path-item.$ref': {
        held: ['Use.edge', 'Use.instead'],
        owed: 'held alone or with words beside it; parameters or any other field beside it have no place',
      },
      'operation.responses': {
        held: ['Operation.responses'],
        owed: 'an operation that states no responses reads as one whose responses are empty',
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
    'OpenAPI text': {
      'OT-032': {
        held: ['Api.paths', 'PathItem'],
        owed: 'paths that are empty mean something, and a description with no paths at all reads the same',
      },
    },
  },
};
