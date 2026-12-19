/** What only Zod can state. */

import type { Group } from '../kinds.js';

export const ZOD_ONLY: Group = {
  unit: 'P8g',
  kinds: {
    'Zod schema': {
      $ZodEnum: { owed: 'held as `Shape[values]`, which loses the names of the entries' },
      $ZodExactOptional: { owed: 'a key that may be absent and may not be `undefined`' },
      $ZodNonOptional: { owed: 'refuses absence after a default has filled it: no element' },
      $ZodNumber: { owed: 'held as `ByKind.number`, which is exact; Zod tests a double' },
      $ZodReadonly: { owed: 'freezes what it produces, which no JSON value shows: no element' },
      $ZodRecord: { owed: 'held as fields or patterns with a rest; a number key schema is not' },
      $ZodTemplateLiteral: { owed: 'the parts of a template have no element' },
    },
    'Zod check': {
      $ZodCheckMultipleOf: {
        owed: 'held exactly as `NumberPart.multipleOf`; Zod tests within a tolerance',
      },
      $ZodCheckProperties: { owed: 'a check on a property of the value: no element' },
      $ZodCheckProperty: { owed: 'a check on a property of the value: no element' },
    },
  },
};
