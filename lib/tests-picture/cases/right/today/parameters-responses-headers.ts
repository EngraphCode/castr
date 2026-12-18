import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with parameters, responses and headers. */
export const PARAMETERS_RESPONSES_HEADERS: FamilyExpectations = {
  'TypeScript types hold': {
    'not judged': ['parameter.in=path'],
  },
  'endpoint definitions hold': {
    right: [
      'parameter.name',
      'parameter.in=query',
      'parameter.in=querystring',
      'parameter.required',
      'parameter.required=true',
      'parameter.schema',
      'parameter.description',
      'response.description',
    ],
    // A cookie parameter is written as a header parameter, so neither is told apart. A
    // response's content changes the definitions and its media type is not in them.
    wrong: ['parameter.in=header', 'parameter.in=cookie', 'response.content'],
    refused: ['responses[a status range]'],
    // Castr refuses a status range among the errors, so the two other kinds of response
    // key cannot be set against it. The last two have no case.
    'not judged': [
      'responses.default',
      'responses[an exact status code]',
      'parameter.in=path',
      'header.style=simple',
    ],
  },
};
