import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with a number, a boolean and `null`, and the values a schema names outright. */
export const NUMBERS_AND_VALUES: FamilyExpectations = {
  'Zod validators decide': {
    right: [
      'type:number',
      'type:boolean',
      'type:null',
      'keyword:type',
      'keyword:const',
      'keyword:enum',
      'keyword:multipleOf',
      'keyword:maximum',
      'keyword:exclusiveMaximum',
      'keyword:minimum',
      'keyword:exclusiveMinimum',
      'text:format: int32',
      'text:format: float',
      'text:format: double',
      'text:a list of types (`type: [..]`)',
    ],
    wrong: ['type:integer', 'text:format: int64'],
    refused: ['text:`const` or an `enum` member that is an object or array'],
  },
  'TypeScript types decide': {
    right: [
      'type:number',
      'type:integer',
      'type:boolean',
      'type:null',
      'keyword:type',
      'keyword:const',
      'keyword:enum',
      'keyword:multipleOf',
      'keyword:maximum',
      'keyword:exclusiveMaximum',
      'keyword:minimum',
      'keyword:exclusiveMinimum',
      'text:format: int32',
      'text:format: float',
      'text:format: double',
      'text:a list of types (`type: [..]`)',
    ],
    wrong: ['text:format: int64'],
    refused: ['text:`const` or an `enum` member that is an object or array'],
  },
};
