/** A format: a name with parameters, on any kind of value, known or not. */

import type { Group } from '../kinds.js';

export const FORMATS: Group = {
  unit: 'P8c',
  kinds: {
    'Draft 2020-12 keyword': {
      format: { owed: 'held on number and string parts only; a format may stand on any kind' },
    },
    'Draft-07 keyword': {
      format: { owed: 'held on number and string parts only; a format may stand on any kind' },
    },
    'Zod schema': {
      $ZodNumberFormat: { owed: 'a number format carries bounds and wholeness, not a name alone' },
      $ZodStringFormat: { owed: 'a format carries parameters and a pattern, not a name alone' },
    },
    'Zod check': {
      $ZodCheckNumberFormat: {
        owed: 'a number format carries bounds and wholeness, not a name alone',
      },
      $ZodCheckStringFormat: {
        owed: 'a format carries parameters and a pattern, not a name alone',
      },
    },
    'JSON Schema text': {
      'JT-085': {
        owed: 'the kinds a format applies to: a format is on number and string parts only',
      },
      'JT-087': { owed: 'a format no tool knows: the set of formats is closed' },
      'JT-126': { owed: 'a format no tool knows: the set of formats is closed' },
    },
  },
};
