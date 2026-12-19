/** What several schemas say at one place, and the order of branches. */

import type { Group } from '../kinds.js';

export const COMBINED_ANNOTATIONS: Group = {
  unit: 'P8h',
  kinds: {
    'JSON Schema text': {
      'JT-025': { owed: 'several values of one annotation at one place: no combining rule' },
      'JT-026': { owed: 'where in a schema an annotation came from: no element' },
      'JT-027': {
        owed: 'an annotation reached across a reference told from one beside it: no element',
      },
      'JT-051': {
        owed: 'the branches of a composition are a list in the prototype; the text gives them no order',
      },
      'JT-098': { owed: 'several `deprecated` values at one place: no combining rule' },
      'JT-099': { owed: 'several directions at one place: no combining rule' },
      'JT-100': { owed: 'the examples of several schemas at one place: no combining rule' },
      'JT-134': { owed: 'several directions at one place: no combining rule' },
    },
  },
};
