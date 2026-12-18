import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with an array. */
export const ARRAYS: FamilyExpectations = {
  'Zod validators decide': {
    right: ['type:array', 'keyword:maxItems', 'keyword:minItems', 'keyword:items'],
    wrong: ['keyword:uniqueItems', 'keyword:prefixItems'],
    refused: [
      'keyword:maxContains',
      'keyword:minContains',
      'keyword:contains',
      'keyword:unevaluatedItems',
    ],
  },
  'TypeScript types decide': {
    right: [
      'type:array',
      'keyword:maxItems',
      'keyword:minItems',
      'keyword:uniqueItems',
      'keyword:items',
    ],
    wrong: ['keyword:prefixItems'],
    refused: [
      'keyword:maxContains',
      'keyword:minContains',
      'keyword:contains',
      'keyword:unevaluatedItems',
    ],
  },
};
