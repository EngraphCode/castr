/** Why `root.ts` holds each of its strings. */

import { COMPONENT_NAME, HTTP_TOKEN, type Reasons } from './reason.js';

export const ROOT_REASONS: Reasons = {
  leaves: {
    'EncodingsByName.names': {
      why: 'data',
      what: 'the names of the properties encodings are given for',
    },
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
    'RootApi.webhooks': { why: 'data', what: 'the names of webhooks' },
    'RootEncoding.headers': {
      why: 'grammar',
      is: 'a single token',
      what: 'the headers of one part of a body, by name',
      grammar: HTTP_TOKEN,
    },
    'RootHeader.examples': { why: 'data', what: 'the names of examples' },
    'RootMedia.examples': { why: 'data', what: 'the names of examples' },
    'RootOperation.callbacks': { why: 'data', what: 'the names of callbacks' },
    'RootParameter.examples': { why: 'data', what: 'the names of examples' },
    'RootResponse.follows': {
      why: 'grammar',
      is: 'a single token',
      what: 'the names of links',
      grammar: COMPONENT_NAME,
    },
    'RootResponse.headers': {
      why: 'grammar',
      is: 'a single token',
      what: 'the headers of a response, by name',
      grammar: HTTP_TOKEN,
    },
  },
  asks: [
    'Fault[method by another name].token',
    'Fault[encoding by another name].token',
    'Fault[format only said].name',
    'RootEncoding.headers',
    'RootResponse.follows',
    'RootResponse.headers',
  ],
};
