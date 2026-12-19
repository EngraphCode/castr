/** The forms data takes outside JSON, and choices of stated values with words of their own. */

import type { Group } from '../kinds.js';

/** What a fact of the format adds to the elements that hold a kind is in the file named. */
export const FORMS_OF_DATA: Group = {
  unit: 'P8k',
  kinds: {
    'OpenAPI text': {
      // Stated by the media type or assumed to be UTF-8: `characterSetOf` in `data-forms.ts`.
      'OT-098': { held: ['Example.value', 'MediaRange.parameters'] },
      // The header's name says that its text has a value to a line: `valuesOf`, the same file.
      'OT-107': { held: ['Response.headers', 'Example.value'] },
      // The media type says that the shape is of the JSON form: `formOf`, the same file.
      'OT-108': { held: ['MediaRange', 'Media.whole'] },
      // A shape is of the data form. The application's own form is beyond what OpenAPI says.
      'OT-117': { held: ['Media.whole', 'Media.each', 'Example.value', 'Styled'] },
      // Held as the choice it is, and read as a list by `annotated-values.ts`.
      'OT-121': { held: ['Shape[one]', 'Shape[some]', 'Shape[values]', 'Shape[said]'] },
    },
  },
};
