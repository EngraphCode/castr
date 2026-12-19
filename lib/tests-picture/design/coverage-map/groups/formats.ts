/** A format: a meaning on text or on numbers, or a name that decides nothing of a shape. */

import type { Coverage, Group } from '../kinds.js';

const FORMAT: Coverage = {
  held: [
    'StringPart.format',
    'StringFormat',
    'NumberPart.format',
    'NumberFormat.name',
    'Said.format',
  ],
};
const ON_TEXT: Coverage = { held: ['StringPart.format', 'StringFormat'] };
/** A range Zod alone names is its bounds. */
const ON_NUMBERS: Coverage = {
  held: ['NumberPart.format', 'NumberFormat.name', 'NumberPart.least', 'NumberPart.most'],
};

export const FORMATS: Group = {
  unit: 'P8c',
  kinds: {
    'Draft 2020-12 keyword': { format: FORMAT },
    'Draft-07 keyword': { format: FORMAT },
    'Zod schema': { $ZodNumberFormat: ON_NUMBERS, $ZodStringFormat: ON_TEXT },
    'Zod check': { $ZodCheckNumberFormat: ON_NUMBERS, $ZodCheckStringFormat: ON_TEXT },
    'JSON Schema text': {
      // A format is on the part for the kind of value it applies to, and refuses no other.
      'JT-085': { held: ['StringPart.format', 'NumberPart.format'] },
      'JT-087': { held: ['Said.format'] },
      'JT-126': { held: ['Said.format'] },
    },
  },
};
