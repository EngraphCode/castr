/** Why `root.ts` holds each of its strings. */

import { HTTP_TOKEN, type Reasons } from './reason.js';

export const ROOT_REASONS: Reasons = {
  leaves: {
    'Fault[chosen twice].key': { why: 'data', what: 'the key of an object that decides a choice' },
    'Fault[names no entry].name': {
      why: 'data',
      what: 'what a program calls a value that its list does not hold',
    },
    'Fault[method by another name].token': {
      why: 'grammar',
      is: 'a single token',
      what: 'the token of a method the formats name',
      grammar: HTTP_TOKEN,
    },
    'Fault[encoding by another name].token': {
      why: 'grammar',
      is: 'a single token',
      what: 'the token of an encoding the RFCs name',
      grammar: 'RFC 2045 section 6.1',
    },
    'Fault[format only said].name': {
      why: 'grammar',
      is: 'a single token',
      what: 'the name of a format that decides something of the shape it is said of',
      grammar:
        'a format attribute (JSON Schema Validation 7), which SPEC-AR-3 names among the strings with a grammar',
    },
    'Fault[keyword only said].name': {
      why: 'data',
      what: 'the keyword that has a place of its own, compared whole',
    },
    'Fault[required beside its field].key': {
      why: 'data',
      what: 'the name of a key that an object says twice must be present',
    },
  },
  asks: [
    'Fault[method by another name].token',
    'Fault[encoding by another name].token',
    'Fault[format only said].name',
  ],
};
