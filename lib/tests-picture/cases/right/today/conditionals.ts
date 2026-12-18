import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with `if`, `then` and `else`. */
export const CONDITIONALS: FamilyExpectations = {
  'Zod validators decide': {
    refused: ['keyword:if', 'keyword:then', 'keyword:else'],
  },
  'TypeScript types decide': {
    refused: ['keyword:if', 'keyword:then', 'keyword:else'],
  },
};
