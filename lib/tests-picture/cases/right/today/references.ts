import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with references and the resources they name. */
export const REFERENCES: FamilyExpectations = {
  'Zod validators decide': {
    right: ['keyword:$ref'],
    refused: ['keyword:$dynamicRef'],
  },
  'TypeScript types decide': {
    right: ['keyword:$ref'],
    refused: ['keyword:$dynamicRef'],
  },
  'Zod validators hold': {
    refused: ['keyword:$dynamicAnchor'],
  },
  'TypeScript types hold': {
    refused: ['keyword:$dynamicAnchor'],
  },
};
