import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with `allOf`. */
export const ALL_OF: FamilyExpectations = {
  'Zod validators decide': {
    right: ['keyword:allOf'],
  },
  'TypeScript types decide': {
    wrong: ['keyword:allOf'],
  },
};
