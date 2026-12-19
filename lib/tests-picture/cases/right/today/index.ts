import { joinFamilies, type GeneratorRecord } from '../expectations.js';

import { ALL_OF } from './all-of.js';
import { ANNOTATIONS } from './annotations.js';
import { ARRAYS } from './arrays.js';
import { BODIES_AND_MEDIA } from './bodies-and-media.js';
import { BOOLEAN_SCHEMAS } from './boolean-schemas.js';
import { CHOICES } from './choices.js';
import { CONDITIONALS } from './conditionals.js';
import { TODAY_DOCUMENTS } from './documents.js';
import { NEGATION } from './negation.js';
import { NUMBERS_AND_VALUES } from './numbers-and-values.js';
import { OBJECTS } from './objects.js';
import { PARAMETERS_RESPONSES_HEADERS } from './parameters-responses-headers.js';
import { PATHS_AND_COMPONENTS } from './paths-and-components.js';
import { TODAY_READER } from './reader.js';
import { REFERENCES } from './references.js';
import { STRINGS } from './strings.js';

const CELLS = joinFamilies([
  ALL_OF,
  ANNOTATIONS,
  ARRAYS,
  BODIES_AND_MEDIA,
  BOOLEAN_SCHEMAS,
  CHOICES,
  CONDITIONALS,
  NEGATION,
  NUMBERS_AND_VALUES,
  OBJECTS,
  PARAMETERS_RESPONSES_HEADERS,
  PATHS_AND_COMPONENTS,
  REFERENCES,
  STRINGS,
]);

/**
 * What today's Castr does, with the cells joined from a file for each family. A family
 * with no file has only rows that are missing.
 */
export const TODAY: GeneratorRecord = {
  cells: CELLS,
  missingBecause: {
    'Zod validators': ['the Zod validators are the same without it'],
    'TypeScript types': ['the TypeScript types are the same without it'],
    'endpoint definitions': [
      'the endpoint definitions are the same without it',
      'Castr emitted no endpoint definitions',
    ],
  },
  documents: TODAY_DOCUMENTS,
  reader: TODAY_READER,
};
