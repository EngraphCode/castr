import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with an object, a closed object and a map. */
export const OBJECTS: FamilyExpectations = {
  'Zod validators decide': {
    right: [
      'type:object',
      'keyword:required',
      'keyword:dependentRequired',
      'keyword:properties',
      'text:`additionalProperties: false`',
      'text:a map: `additionalProperties` with a schema',
      'text:a map: a `propertyNames` that refuses no name',
    ],
    wrong: ['keyword:dependentSchemas', 'keyword:unevaluatedProperties'],
    refused: [
      'keyword:maxProperties',
      'keyword:minProperties',
      'keyword:additionalProperties',
      'keyword:patternProperties',
      'keyword:propertyNames',
    ],
  },
  'TypeScript types decide': {
    right: [
      'type:object',
      'keyword:required',
      'keyword:dependentRequired',
      'keyword:properties',
      'keyword:dependentSchemas',
      'keyword:unevaluatedProperties',
      'text:`additionalProperties: false`',
      'text:a map: `additionalProperties` with a schema',
      'text:a map: a `propertyNames` that refuses no name',
    ],
    refused: [
      'keyword:maxProperties',
      'keyword:minProperties',
      'keyword:additionalProperties',
      'keyword:patternProperties',
      'keyword:propertyNames',
    ],
  },
};
