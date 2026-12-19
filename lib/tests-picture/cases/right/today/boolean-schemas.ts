import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with `true` and `false` as schemas. */
export const BOOLEAN_SCHEMAS: FamilyExpectations = {
  'Zod validators decide': {
    right: ['text:`true` as a schema', 'text:`false` as a schema'],
  },
  'TypeScript types decide': {
    right: ['text:`true` as a schema', 'text:`false` as a schema'],
  },
};
