import type { FamilyExpectations } from '../expectations.js';

/** What today's Castr does with a string: its type, lengths, pattern and formats. */
export const STRINGS: FamilyExpectations = {
  'Zod validators decide': {
    right: [
      'type:string',
      'keyword:maxLength',
      'keyword:minLength',
      'keyword:format',
      'text:format: date',
      'text:format: hostname',
      'text:format: ipv4',
      'text:format: ipv6',
      'text:format: uri',
    ],
    wrong: [
      'keyword:pattern',
      'text:format: date-time',
      'text:format: time',
      'text:format: duration',
      'text:format: email',
      'text:format: uuid',
    ],
    refused: [
      'text:format: uri-reference',
      'text:format: uri-template',
      'text:format: json-pointer',
      'text:format: relative-json-pointer',
      'text:format: regex',
    ],
    'not judged': [
      'text:format: idn-email',
      'text:format: idn-hostname',
      'text:format: iri',
      'text:format: iri-reference',
    ],
  },
  'TypeScript types decide': {
    right: [
      'type:string',
      'keyword:maxLength',
      'keyword:minLength',
      'keyword:pattern',
      'keyword:format',
      'text:format: date-time',
      'text:format: date',
      'text:format: time',
      'text:format: duration',
      'text:format: email',
      'text:format: hostname',
      'text:format: ipv4',
      'text:format: ipv6',
      'text:format: uri',
      'text:format: uuid',
    ],
    refused: [
      'text:format: uri-reference',
      'text:format: uri-template',
      'text:format: json-pointer',
      'text:format: relative-json-pointer',
      'text:format: regex',
    ],
    'not judged': [
      'text:format: idn-email',
      'text:format: idn-hostname',
      'text:format: iri',
      'text:format: iri-reference',
    ],
  },
};
