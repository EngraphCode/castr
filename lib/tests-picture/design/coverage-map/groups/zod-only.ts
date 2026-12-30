/** What only Zod can state. */

import type { Group } from '../kinds.js';

export const ZOD_ONLY: Group = {
  unit: 'P8g',
  kinds: {
    'Zod schema': {
      $ZodEnum: { held: ['Shape[values]', 'Said.entryNames'] },
      // What sets it apart from `optional` is that it refuses `undefined`, which no JSON
      // value holds (SPEC-P-5).
      $ZodExactOptional: { held: ['Field.presence'] },
      // The key must be there, and a default inside it never fills it.
      $ZodNonOptional: { held: ['Field.presence'] },
      // Doubles keep the order of the decimals that stand for them.
      $ZodNumber: { held: ['ByKind.number'] },
      $ZodReadonly: { held: ['Said.frozen'] },
      $ZodRecord: {
        held: [
          'ObjectPart.fields',
          'ObjectPart.patterns',
          'KeysByPattern',
          'KeysByShape',
          'ObjectPart.names',
          'ObjectPart.rest',
        ],
        refused:
          'SPEC-P-2: a key schema of numbers renames the keys it takes, as `01` to `1`; Appendix A has no row for it, and is owed one',
      },
      $ZodTemplateLiteral: {
        held: [
          'Template.pieces',
          'Piece[text].text',
          'Piece[value].shape',
          'Piece[value].presence',
        ],
      },
    },
    'Zod check': {
      $ZodCheckMultipleOf: { held: ['NumberPart.nearMultipleOf'] },
      $ZodCheckProperties: {
        held: ['Tested.by', 'ObjectPart.fields'],
        refused:
          'SPEC-P-5: a property no JSON value states, as the length of a string in UTF-16 units; Appendix A has no row for it, and is owed one',
      },
      $ZodCheckProperty: {
        held: ['Tested.by', 'ObjectPart.fields'],
        refused:
          'SPEC-P-5: a property no JSON value states, as the length of a string in UTF-16 units; Appendix A has no row for it, and is owed one',
      },
    },
  },
};
