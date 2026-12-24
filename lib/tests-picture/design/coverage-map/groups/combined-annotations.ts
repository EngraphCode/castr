/** What several schemas say at one place, and the order of branches. */

import type { Group } from '../kinds.js';

/**
 * Each schema's words stay with its own shape, in the definition that holds it, and what is
 * said of one place of a value is computed from them: `heard.ts` takes them together.
 */
export const COMBINED_ANNOTATIONS: Group = {
  unit: 'P8h',
  kinds: {
    'JSON Schema text': {
      'JT-025': { held: ['Shape[said]', 'Shape[all]'] },
      // The keyword is the fact's name. The place is the shape's, in its definition.
      'JT-026': { held: ['Shape[said]', 'Definition.id'] },
      'JT-027': { held: ['Shape[said]', 'Shape[reference]'] },
      // A list, which canonical puts in one order. The branches of `first` keep theirs.
      'JT-051': { held: ['Shape[all]', 'Shape[some]', 'Shape[one]'] },
      'JT-098': { held: ['Said.deprecated'] },
      'JT-099': { held: ['Said.direction'] },
      'JT-100': { held: ['Said.examples'] },
      'JT-134': { held: ['Said.direction'] },
    },
  },
};
