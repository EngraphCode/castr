/** Why `types/runtime.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const RUNTIME_REASONS: Reasons = {
  leaves: {
    'Passed[text].parts': {
      why: 'data',
      what: 'the text between the readings in a value a link passes',
    },
    'Runtime.part[header].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a header, read at run time',
      grammar: HTTP_TOKEN,
    },
    'Runtime.part[query or path].name': {
      why: 'data',
      what: 'the name of a query or path parameter, read at run time',
    },
    'Runtime.part.steps': { why: 'data', what: 'the keys that lead into a body' },
  },
  asks: ['Runtime.part[header].name'],
};
