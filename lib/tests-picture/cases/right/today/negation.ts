import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with `not`. */
export const NEGATION: FamilyExpectations = {
  'Zod validators decide': {
    refused: ['keyword:not'],
  },
  'TypeScript types decide': {
    refused: ['keyword:not'],
  },
};
