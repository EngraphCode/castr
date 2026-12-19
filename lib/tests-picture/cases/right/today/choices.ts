import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with `anyOf` and `oneOf`. */
export const CHOICES: FamilyExpectations = {
  'Zod validators decide': {
    right: ['keyword:anyOf', 'keyword:oneOf'],
  },
  'TypeScript types decide': {
    right: ['keyword:anyOf', 'keyword:oneOf'],
  },
};
