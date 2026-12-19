/** Why `root.ts` holds each of its strings. */

import { ANCHOR, COMPONENT_NAME, HTTP_TOKEN, type Reasons } from './reason.js';

export const ROOT_REASONS: Reasons = {
  leaves: {
    'Defined.aliases': {
      why: 'grammar',
      is: 'an identifier or a reference as spelt',
      what: 'the names a source gave a definition: a key, an anchor, an identifier',
      grammar: 'an anchor (JSON Schema core 8.2.2) and a URI (RFC 3986) are among them',
      doubt:
        'Three kinds in one list: a key is data, an anchor is a token and an identifier is a URI. Nothing says which each is',
    },
    'EncodingsByName.names': {
      why: 'data',
      what: 'the names of the properties encodings are given for',
    },
    'Fault[anchor of nothing].anchor': {
      why: 'grammar',
      is: 'a single token',
      what: 'the dynamic anchor that leads to nothing',
      grammar: ANCHOR,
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
    'Fault[required beside its field].key': {
      why: 'data',
      what: 'the name of a key that an object says twice must be present',
    },
    'Fault[template of another path].template': {
      why: 'grammar',
      is: 'none of the four',
      what: 'the own text of a path that does not read as its parts',
      grammar: 'a path with variables in braces (the Paths Object of OpenAPI)',
      doubt:
        'Its parts are beside it and say all of it, so it can be printed from them and need not be held',
    },
    'Fault[template of another server].template': {
      why: 'grammar',
      is: 'none of the four',
      what: 'the own text of a server’s address that does not read as its parts',
      grammar: 'a server URL with variables in braces (OpenAPI 4.8.5)',
      doubt:
        'Its parts are beside it and say all of it, so it can be printed from them and need not be held',
    },
    'RootPath.template': {
      why: 'grammar',
      is: 'none of the four',
      what: 'the own text of a path, whose parts are beside it',
      grammar: 'a path with variables in braces (the Paths Object of OpenAPI)',
      doubt:
        'Its parts are beside it and say all of it, so it can be printed from them and need not be held',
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
    'Defined.aliases',
    'Fault[anchor of nothing].anchor',
    'Fault[method by another name].token',
    'Fault[encoding by another name].token',
    'Fault[format only said].name',
    'Fault[template of another path].template',
    'Fault[template of another server].template',
    'RootPath.template',
    'RootEncoding.headers',
    'RootResponse.follows',
    'RootResponse.headers',
  ],
};
